import "dotenv/config"
import { spawnSync } from "node:child_process"

function correr(comando, args, env = process.env) {
  const resultado = spawnSync(comando, args, { stdio: "inherit", env })
  if (resultado.status !== 0) {
    throw new Error(`${comando} ${args.join(" ")} falhou com código ${resultado.status ?? "desconhecido"}`)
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

correr("pnpm", ["exec", "prisma", "generate"])

const fontes = [
  urlMigracao(),
  process.env.DATABASE_URL ? { nome: "DATABASE_URL", url: process.env.DATABASE_URL } : null,
].filter(Boolean)

let ultimoErro
for (const fonte of fontes) {
  for (let tentativa = 1; tentativa <= 3; tentativa += 1) {
    try {
      console.log(`vercel-build: prisma migrate deploy via ${fonte.nome} (tentativa ${tentativa}/3)`)
      correr("pnpm", ["exec", "prisma", "migrate", "deploy"], {
        ...process.env,
        DIRECT_URL: fonte.url,
        DATABASE_URL: process.env.DATABASE_URL || fonte.url,
      })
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

correr("pnpm", ["exec", "next", "build"])
