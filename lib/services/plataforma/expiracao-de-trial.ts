import { prisma } from "@/lib/prisma"
import { resolverTrial } from "@/lib/services/resolver-trial"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const LOTE = 100

export async function expirarTrialsVencidos(agora = new Date()) {
  const vencidos = await prisma.tenant.findMany({
    where: { status: "TRIAL", trialAteEm: { lte: agora } },
    orderBy: [{ trialAteEm: "asc" }, { id: "asc" }],
    take: LOTE,
    select: { id: true },
  })
  for (const { id } of vencidos) {
    await prismaDoTenant(id).$transaction((tx) => resolverTrial(tx, id, agora))
  }
  return { processados: vencidos.length, podeHaverMais: vencidos.length === LOTE }
}

/** RF-006: aplica a suspensão de criação após a carência de inadimplência. Leituras continuam liberadas. */
export async function suspenderInadimplentesVencidos(agora = new Date()) {
  const vencidos = await prisma.assinaturaSaas.findMany({
    where: { status: "INADIMPLENTE", suspenderEm: { lte: agora } },
    orderBy: [{ suspenderEm: "asc" }, { id: "asc" }],
    take: LOTE,
    select: { tenantId: true, id: true },
  })
  for (const assinatura of vencidos) {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`assinatura-saas:${assinatura.tenantId}`}))`
      const atual = await tx.assinaturaSaas.findFirst({ where: { id: assinatura.id, status: "INADIMPLENTE", suspenderEm: { lte: agora } }, select: { tenantId: true } })
      if (!atual) return
      await tx.tenant.updateMany({ where: { id: atual.tenantId, status: "ATIVO" }, data: { status: "SUSPENSO" } })
      await tx.auditLog.create({ data: { tenantId: atual.tenantId, entidade: "AssinaturaSaas", entidadeId: atual.tenantId, acao: "SUSPENDER_INADIMPLENCIA", depois: { suspensoEm: agora.toISOString() } } })
    })
  }
  return { processados: vencidos.length, podeHaverMais: vencidos.length === LOTE }
}
