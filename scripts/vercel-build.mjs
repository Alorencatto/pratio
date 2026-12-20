import "dotenv/config"
import { spawnSync } from "node:child_process"
import pg from "pg"

const MIGRACAO_FALHA = "20261219120000_rendimento_real_receita"
const MIGRACOES_IDEMPOTENTES = ["20261220120000_motivo_padrao_perda"]

function correr(comando, args, env = process.env) {
  const resultado = spawnSync(comando, args, { encoding: "utf8", env })
  if (resultado.stdout) process.stdout.write(resultado.stdout)
  if (resultado.stderr) process.stderr.write(resultado.stderr)
  return resultado
}

function exigir(comando, args, env = process.env) {
  const resultado = correr(comando, args, env)
  if (resultado.status !== 0) {
    const erro = new Error(`${comando} ${args.join(" ")} falhou com código ${resultado.status ?? "desconhecido"}`)
    erro.saida = `${resultado.stdout ?? ""}\n${resultado.stderr ?? ""}`
    throw erro
  }
}

function esperar(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function urlMigracao() {
  if (process.env.DIRECT_URL) return { nome: "DIRECT_URL", url: process.env.DIRECT_URL }
  if (process.env.DATABASE_URL_UNPOOLED) return { nome: "DATABASE_URL_UNPOOLED", url: process.env.DATABASE_URL_UNPOOLED }
  if (process.env.POSTGRES_URL_NON_POOLING) return { nome: "POSTGRES_URL_NON_POOLING", url: process.env.POSTGRES_URL_NON_POOLING }
  if (process.env.DATABASE_URL) return { nome: "DATABASE_URL", url: process.env.DATABASE_URL }
  return { nome: "vazia", url: "" }
}

function envDaFonte(fonte) {
  return {
    ...process.env,
    DIRECT_URL: fonte.url,
    DATABASE_URL: process.env.DATABASE_URL || fonte.url,
  }
}

async function comBanco(url, fn) {
  const client = new pg.Client({ connectionString: url })
  await client.connect()
  try {
    return await fn(client)
  } finally {
    await client.end()
  }
}

async function lerEstado(url) {
  return comBanco(url, async (client) => {
    const migracao = await client.query(
      `SELECT finished_at, rolled_back_at, logs
         FROM "_prisma_migrations"
        WHERE migration_name = $1
        ORDER BY started_at DESC
        LIMIT 1`,
      [MIGRACAO_FALHA],
    )
    const colunas = await client.query(
      `SELECT column_name
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'config_financeira'
          AND column_name IN ('janelaRendimentoLotes', 'limiteAlertaRendimentoPercent')`,
    )
    const tabelas = await client.query(
      `SELECT to_regclass('public.rendimentos_registrados') AS rendimentos,
              to_regclass('public.receita_versoes') AS versoes`,
    )
    return {
      registro: migracao.rows[0] ?? null,
      colunas: colunas.rows.map((linha) => linha.column_name),
      rendimentos: Boolean(tabelas.rows[0]?.rendimentos),
      versoes: Boolean(tabelas.rows[0]?.versoes),
    }
  })
}

function estadoDoSchema(estado) {
  const temJanela = estado.colunas.includes("janelaRendimentoLotes")
  const temLimite = estado.colunas.includes("limiteAlertaRendimentoPercent")
  const aplicados = [temJanela, temLimite, estado.rendimentos, estado.versoes].filter(Boolean).length
  if (aplicados === 0) return "vazio"
  if (aplicados === 4) return "completo"
  return "parcial"
}

async function completarSchemaParcial(url) {
  await comBanco(url, async (client) => {
    await client.query(`ALTER TABLE "config_financeira" ADD COLUMN IF NOT EXISTS "janelaRendimentoLotes" INTEGER NOT NULL DEFAULT 5`)
    await client.query(`ALTER TABLE "config_financeira" ADD COLUMN IF NOT EXISTS "limiteAlertaRendimentoPercent" DECIMAL(5,2) NOT NULL DEFAULT 10`)
    await client.query(`
      CREATE TABLE IF NOT EXISTS "rendimentos_registrados" (
        "id" TEXT NOT NULL,
        "tenantId" TEXT NOT NULL,
        "receitaId" TEXT NOT NULL,
        "ordemProducaoId" TEXT,
        "data" DATE NOT NULL,
        "qtdeEsperada" DECIMAL(12,3) NOT NULL,
        "qtdeReal" DECIMAL(12,3) NOT NULL,
        "userId" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "rendimentos_registrados_pkey" PRIMARY KEY ("id")
      )
    `)
    await client.query(`
      CREATE TABLE IF NOT EXISTS "receita_versoes" (
        "id" TEXT NOT NULL,
        "tenantId" TEXT NOT NULL,
        "receitaId" TEXT NOT NULL,
        "numero" INTEGER NOT NULL,
        "snapshot" JSONB NOT NULL,
        "motivo" TEXT,
        "userId" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "receita_versoes_pkey" PRIMARY KEY ("id")
      )
    `)
    await client.query(`CREATE INDEX IF NOT EXISTS "rendimentos_registrados_tenantId_receitaId_createdAt_idx" ON "rendimentos_registrados"("tenantId", "receitaId", "createdAt")`)
    await client.query(`CREATE INDEX IF NOT EXISTS "rendimentos_registrados_tenantId_data_idx" ON "rendimentos_registrados"("tenantId", "data")`)
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS "receita_versoes_receitaId_numero_key" ON "receita_versoes"("receitaId", "numero")`)
    await client.query(`CREATE INDEX IF NOT EXISTS "receita_versoes_tenantId_receitaId_createdAt_idx" ON "receita_versoes"("tenantId", "receitaId", "createdAt")`)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "ordens_producao"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
    await client.query(`
      DO $$ BEGIN
        ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `)
  })
}

/** Migrations com DDL idempotente podem ser reaplicadas após uma falha parcial (#200). */
async function resolverFalhasIdempotentes(fonte) {
  const falhas = await comBanco(fonte.url, async (client) => {
    const resultado = await client.query(
      `SELECT migration_name
         FROM "_prisma_migrations"
        WHERE finished_at IS NULL
          AND rolled_back_at IS NULL
          AND migration_name = ANY($1::text[])`,
      [MIGRACOES_IDEMPOTENTES],
    )
    return resultado.rows.map((linha) => linha.migration_name)
  })
  for (const nome of falhas) {
    console.log(`vercel-build: migration idempotente ${nome} marcada como falha; resolvendo como rolled-back para reaplicar`)
    exigir("pnpm", ["exec", "prisma", "migrate", "resolve", "--rolled-back", nome], envDaFonte(fonte))
  }
  return falhas.length > 0
}

async function recuperarP3009(fonte) {
  const estado = await lerEstado(fonte.url)
  const falhou = estado.registro && !estado.registro.finished_at && !estado.registro.rolled_back_at
  if (!falhou) return false

  const log = String(estado.registro.logs ?? "").slice(0, 1500)
  console.log(`vercel-build: migration ${MIGRACAO_FALHA} está marcada como falha`)
  if (log) console.log(`vercel-build: log original da migration:\n${log}`)

  const schema = estadoDoSchema(estado)
  console.log(`vercel-build: estado do schema após a falha: ${schema}`)

  if (schema === "parcial") {
    console.log("vercel-build: completando objetos parciais da migration")
    await completarSchemaParcial(fonte.url)
  }

  const marca = schema === "vazio" ? "--rolled-back" : "--applied"
  console.log(`vercel-build: prisma migrate resolve ${marca} ${MIGRACAO_FALHA}`)
  exigir("pnpm", ["exec", "prisma", "migrate", "resolve", marca, MIGRACAO_FALHA], envDaFonte(fonte))
  return true
}

function migrar(fonte) {
  console.log(`vercel-build: prisma migrate deploy via ${fonte.nome}`)
  return correr("pnpm", ["exec", "prisma", "migrate", "deploy"], envDaFonte(fonte))
}

exigir("pnpm", ["exec", "prisma", "generate"])

const fontes = [
  urlMigracao(),
  process.env.DATABASE_URL ? { nome: "DATABASE_URL", url: process.env.DATABASE_URL } : null,
].filter((fonte, indice, lista) => fonte && lista.findIndex((item) => item?.url === fonte.url) === indice)

let ultimoErro
for (const fonte of fontes) {
  for (let tentativa = 1; tentativa <= 3; tentativa += 1) {
    try {
      console.log(`vercel-build: tentativa ${tentativa}/3 via ${fonte.nome}`)
      let resultado = migrar(fonte)
      if (resultado.status !== 0 && `${resultado.stdout}\n${resultado.stderr}`.includes("P3009")) {
        const resolveuIdempotente = await resolverFalhasIdempotentes(fonte)
        const recuperou = await recuperarP3009(fonte)
        if (resolveuIdempotente || recuperou) resultado = migrar(fonte)
      }
      if (resultado.status !== 0) {
        throw new Error(`prisma migrate deploy falhou com código ${resultado.status}`)
      }
      ultimoErro = undefined
      break
    } catch (erro) {
      ultimoErro = erro
      if (tentativa < 3) esperar(4000)
    }
  }
  if (!ultimoErro) break
}
if (ultimoErro) throw ultimoErro

exigir("pnpm", ["exec", "next", "build"])
