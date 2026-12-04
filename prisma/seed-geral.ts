import "dotenv/config"

import { prisma } from "../lib/prisma"
import { ehBancoLocal, SENHA_DE_DESENVOLVIMENTO } from "./seed-demo/apoio"
import { CONFIGURACAO_SEED_GERAL, semearCatalogoGeral } from "./seed-demo/geral"

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed não deve ser executado em produção.")
  }
  const config = CONFIGURACAO_SEED_GERAL
  if (!ehBancoLocal(process.env.DATABASE_URL) && process.env.CONFIRMAR_SEED_NAO_LOCAL !== config.slug) {
    throw new Error(
      `DATABASE_URL não aponta para localhost. Para semear um banco remoto, confirme com CONFIRMAR_SEED_NAO_LOCAL=${config.slug}.`,
    )
  }

  const resultado = await semearCatalogoGeral(config)
  const acesso = process.env.SEED_DEMO_SENHA
    ? `${config.email} (senha definida em SEED_DEMO_SENHA)`
    : `${config.email} / ${SENHA_DE_DESENVOLVIMENTO}`
  console.info(
    `Seed geral (${config.negocio}): ${resultado.insumos} insumos, ${resultado.receitas} receitas, ${resultado.produtos} produtos, ${resultado.clientes} clientes e ${resultado.pedidos} pedidos. Acesso: ${acesso}`,
  )
}

main()
  .catch((erro: unknown) => {
    console.error(erro)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
