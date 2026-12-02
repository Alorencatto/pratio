import { prisma } from "@/lib/prisma"

/** Resolve apenas o identificador do negócio pelo slug; os dados de negócio são lidos depois com prismaDoTenant. */
export async function resolverTenantPublico(slug: string): Promise<{ id: string } | null> {
  const tenant = await prisma.tenant.findUnique({ where: { slug }, select: { id: true, status: true } })
  if (!tenant || !["TRIAL", "ATIVO"].includes(tenant.status)) return null
  return { id: tenant.id }
}

export async function vitrineEstaSuspensa(slug: string) {
  const tenant = await prisma.tenant.findUnique({ where: { slug }, select: { status: true } })
  return tenant?.status === "SUSPENSO"
}

/** Resolve o tenant por token de acompanhamento; nenhum campo do pedido é retornado sem o client isolado. */
export async function resolverTenantDoPedidoPublico(token: string): Promise<{ id: string } | null> {
  const pedido = await prisma.pedido.findUnique({ where: { publicToken: token }, select: { tenantId: true } })
  if (!pedido) return null
  const tenant = await prisma.tenant.findUnique({ where: { id: pedido.tenantId }, select: { id: true, status: true } })
  if (!tenant || tenant.status === "CANCELADO") return null
  return { id: tenant.id }
}
