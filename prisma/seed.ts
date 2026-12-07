import "dotenv/config"

import { hashSync } from "bcryptjs"

import { PLANOS_SAAS } from "../lib/config/planos"
import { prisma } from "../lib/prisma"
import { aplicarPadroesDoTenant } from "../lib/services/onboarding"
import type { TipoOperacao } from "../lib/generated/prisma/enums"
import { SENHA_DE_DESENVOLVIMENTO } from "./seed-demo/apoio"
import { semearRefeicoesDemo } from "./seed-refeicoes"

export { SENHA_DE_DESENVOLVIMENTO }

/** Planos (seção 13). Idempotente: pode ser executado várias vezes. */
async function semearPlanos() {
  for (const plano of PLANOS_SAAS) {
    const dados = {
      nome: plano.nome,
      precoMensalCentavos: plano.precoMensalCentavos,
      limitePedidosMes: plano.limitePedidosMes,
      limiteProdutos: plano.limiteProdutos,
      limiteMembros: plano.limiteMembros,
      limiteCreditosAssistenteMes: plano.limiteCreditosAssistenteMes,
      modulosIncluidos: plano.modulosIncluidos,
      ativo: true,
    }
    await prisma.planoSaas.upsert({
      where: { codigo: plano.codigo },
      create: { codigo: plano.codigo, ...dados },
      update: dados,
    })
  }
}

/** Equipe da plataforma + dois tenants de demonstração (útil para testar o isolamento à mão). Idempotente. */
async function semearUsuariosDeDesenvolvimento() {
  const passwordHash = hashSync(SENHA_DE_DESENVOLVIMENTO, 10)
  const agora = new Date()
  const criados: Array<{ email: string; userId: string; tenantId: string }> = []

  await prisma.user.upsert({
    where: { email: "admin@pratio.local" },
    create: { email: "admin@pratio.local", nome: "Equipe Pratio", passwordHash, emailVerifiedAt: agora, superAdmin: true },
    update: { superAdmin: true },
  })

  for (const negocio of [
    { email: "ana@pratio.local", nome: "Ana", nomeNegocio: "Doces da Ana", slug: "doces-da-ana", tipo: "DOCERIA" as TipoOperacao },
    { email: "bruno@pratio.local", nome: "Bruno", nomeNegocio: "Salgados do Bruno", slug: "salgados-do-bruno", tipo: "MARMITA_TRADICIONAL" as TipoOperacao },
  ]) {
    const user = await prisma.user.upsert({
      where: { email: negocio.email },
      create: { email: negocio.email, nome: negocio.nome, passwordHash, emailVerifiedAt: agora },
      update: {},
    })
    const tenant = await prisma.tenant.upsert({
      where: { slug: negocio.slug },
      create: {
        nome: negocio.nomeNegocio,
        slug: negocio.slug,
        email: negocio.email,
        tipoOperacao: negocio.tipo,
        trialAteEm: new Date(agora.getTime() + 14 * 86_400_000),
      },
      update: { tipoOperacao: negocio.tipo },
    })
    await prisma.membership.upsert({
      where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
      create: { userId: user.id, tenantId: tenant.id, papel: "DONO" },
      update: {},
    })
    await prisma.configFinanceira.upsert({ where: { tenantId: tenant.id }, create: { tenantId: tenant.id }, update: {} })
    // Padrões do tipo (módulos, categorias, modelos). Sem marcar o onboarding como concluído: o fluxo da tela ainda é testado.
    await aplicarPadroesDoTenant(tenant.id, negocio.tipo)
    criados.push({ email: negocio.email, userId: user.id, tenantId: tenant.id })
  }
  return criados
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed não deve ser executado em produção.")
  }
  await semearPlanos()
  const negocios = await semearUsuariosDeDesenvolvimento()
  const bruno = negocios.find((negocio) => negocio.email === "bruno@pratio.local")
  if (bruno) {
    const exemplo = await semearRefeicoesDemo(bruno.tenantId, bruno.userId)
    console.info(`Seed de refeições (Salgados do Bruno): ${exemplo.insumos} insumos, ${exemplo.receitas} receitas e ${exemplo.produtos} produtos.`)
  }
  console.info(
    `Seed concluído: ${PLANOS_SAAS.length} planos, equipe (admin@pratio.local) e 2 tenants (ana@/bruno@pratio.local). Senha: ${SENHA_DE_DESENVOLVIMENTO}`,
  )
}

main()
  .catch((erro: unknown) => {
    console.error(erro)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
