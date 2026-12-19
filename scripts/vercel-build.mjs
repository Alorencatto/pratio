import { spawnSync } from "node:child_process"

function correr(comando, args) {
  const resultado = spawnSync(comando, args, { stdio: "inherit", env: process.env })
  if (resultado.status !== 0) {
    throw new Error(`${comando} ${args.join(" ")} falhou com código ${resultado.status ?? "desconhecido"}`)
  }
}

function esperar(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

correr("pnpm", ["exec", "prisma", "generate"])

const tentativas = 5
let ultimoErro
for (let tentativa = 1; tentativa <= tentativas; tentativa += 1) {
  try {
    console.log(`vercel-build: prisma migrate deploy (tentativa ${tentativa}/${tentativas})`)
    correr("pnpm", ["exec", "prisma", "migrate", "deploy"])
    ultimoErro = undefined
    break
  } catch (erro) {
    ultimoErro = erro
    if (tentativa < tentativas) esperar(4000)
  }
}
if (ultimoErro) throw ultimoErro

correr("pnpm", ["exec", "next", "build"])
