import { hashSync } from "bcryptjs"

import { prisma } from "@/lib/prisma"

/** Zera todas as tabelas (inclusive planos) entre testes. Só roda no banco `_test`. */
export async function limparBanco(): Promise<void> {
  const nome = new URL(process.env.DATABASE_URL ?? "").pathname.replace(/^\//, "")
  if (!nome.endsWith("_test")) throw new Error(`Recusando limpar "${nome}": não é um banco de testes.`)
  const tabelas = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`
  if (tabelas.length === 0) return
  const lista = tabelas.map((t) => `"${t.tablename}"`).join(", ")
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${lista} RESTART IDENTITY CASCADE`)
}

let sequencia = 0

/** Cria usuário + tenant + membership de Dono, direto no banco. */
export async function criarTenantDeTeste(nome = "Negocio") {
  sequencia += 1
  const sufixo = `${Date.now()}-${sequencia}`
  const user = await prisma.user.create({
    data: {
      email: `dono-${sufixo}@teste.local`,
      nome: `Dono ${nome}`,
      passwordHash: hashSync("senha-de-teste-123", 4),
      emailVerifiedAt: new Date(),
    },
  })
  const tenant = await prisma.tenant.create({ data: { nome, slug: `negocio-${sufixo}` } })
  await prisma.membership.create({ data: { userId: user.id, tenantId: tenant.id, papel: "DONO" } })
  await prisma.configFinanceira.create({ data: { tenantId: tenant.id } })
  return { user, tenant }
}
