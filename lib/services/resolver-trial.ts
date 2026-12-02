import { conflito } from "@/lib/http/erros"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

/** RF-006. Consolida a expiração do trial no mesmo acesso que consulta o plano. */
export async function resolverTrial(tx: TransacaoDoTenant, tenantId: string, agora: Date) {
  const tenant = await tx.tenant.findUniqueOrThrow({
    where: { id: tenantId }, select: { status: true, trialAteEm: true },
  })
  if (tenant.status !== "TRIAL" || !tenant.trialAteEm || tenant.trialAteEm > agora) return tenant.trialAteEm

  const gratis = await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
  if (!gratis) throw conflito("PLANO_GRATIS_INDISPONIVEL", "O plano Grátis precisa ser configurado pela plataforma.")
  const transicao = await tx.tenant.updateMany({
    where: { id: tenantId, status: "TRIAL", trialAteEm: { lte: agora } },
    data: { status: "ATIVO", trialAteEm: null },
  })
  if (transicao.count) {
    await tx.assinaturaSaas.upsert({
      where: { tenantId },
      create: { tenantId, planoId: gratis.id, status: "ATIVA", inicioEm: agora },
      update: { planoId: gratis.id, status: "ATIVA", inicioEm: agora, proximaCobrancaEm: null },
    })
    await tx.auditLog.create({ data: {
      tenantId, entidade: "AssinaturaSaas", entidadeId: tenantId, acao: "EXPIRAR_TRIAL",
      depois: { plano: "gratis" },
    } })
  }
  return null
}

