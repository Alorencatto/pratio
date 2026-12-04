import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const GET = rota<{ id: string }>(async ({ params }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const pedido = await prismaDoTenant(tenantId).pedido.findFirst({
    where: { clienteId: params.id },
    orderBy: { numero: "desc" },
    select: { itens: { select: { produtoId: true, quantidade: true } } },
  })
  return NextResponse.json(pedido)
})
