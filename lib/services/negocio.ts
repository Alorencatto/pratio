import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/** Dados básicos do negócio do tenant da sessão (a extension restringe o `Tenant` ao próprio id). */
export async function obterNegocio(tenantId: string) {
  const negocio = await prismaDoTenant(tenantId).tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, nome: true, slug: true, logoUrl: true, logoChave: true, corPrimaria: true, status: true, trialAteEm: true, timezone: true },
  })
  if (!negocio) return null
  // Logos antigos apontavam para a vitrine pública; no painel usamos a rota autenticada.
  const logoUrl =
    negocio.logoUrl?.startsWith("/api/public/") && negocio.logoChave
      ? `/api/v1/negocio/logo?v=${negocio.logoChave.split("/").at(-1)?.replace(/\.webp$/i, "") ?? "1"}`
      : negocio.logoUrl
  const { logoChave: _logoChave, ...resto } = negocio
  return { ...resto, logoUrl }
}
