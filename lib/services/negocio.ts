import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/** Dados básicos do negócio do tenant da sessão (a extension restringe o `Tenant` ao próprio id). */
export async function obterNegocio(tenantId: string) {
  return prismaDoTenant(tenantId).tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, nome: true, slug: true, logoUrl: true, status: true, trialAteEm: true, timezone: true },
  })
}
