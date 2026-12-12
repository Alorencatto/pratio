import { execFileSync } from "node:child_process"

import { Client } from "pg"

/** URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. */
export function urlBancoDeTeste(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL
  const base = process.env.DATABASE_URL ?? "postgresql://pratio:pratio@localhost:5432/pratio"
  const url = new URL(base)
  url.pathname = "/pratio_test"
  return url.toString()
}

/** Cria o banco de testes (se não existir) e aplica as migrations. Recusa bancos que não terminam em `_test`. */
export async function prepararBancoDeTeste(urlTeste: string = urlBancoDeTeste()): Promise<void> {
  const alvo = new URL(urlTeste)
  const nomeBanco = alvo.pathname.replace(/^\//, "")
  if (!/^[a-z0-9_]+$/.test(nomeBanco) || !nomeBanco.endsWith("_test")) {
    throw new Error(`Recusando preparar "${nomeBanco}": o banco de testes deve terminar em _test.`)
  }

  const admin = new URL(urlTeste)
  admin.pathname = "/postgres"
  const client = new Client({ connectionString: admin.toString() })
  await client.connect()
  try {
    const existe = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [nomeBanco])
    if (existe.rowCount === 0) await client.query(`CREATE DATABASE "${nomeBanco}"`)
  } finally {
    await client.end()
  }

  execFileSync(
    process.execPath,
    ["node_modules/prisma/build/index.js", "migrate", "deploy"],
    {
      stdio: "pipe",
      env: {
        ...process.env,
        DATABASE_URL: urlTeste,
        // prisma.config.ts prefere DIRECT_URL/UNPOOLED — forçar o banco de teste.
        DIRECT_URL: urlTeste,
        DATABASE_URL_UNPOOLED: urlTeste,
        POSTGRES_URL_NON_POOLING: urlTeste,
      },
      cwd: process.cwd(),
    },
  )
}
