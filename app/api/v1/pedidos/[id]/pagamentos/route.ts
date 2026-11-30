import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaPagamentoPedido } from "@/lib/schemas/pedido"
import { registrarPagamento } from "@/lib/services/pagamentos-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  return NextResponse.json(await registrarPagamento(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, esquemaPagamentoPedido.parse(corpo)), { status: 201 })
})
