import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaDuplicarPedido } from "@/lib/schemas/pedido"
import { duplicarPedido } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const dados = esquemaDuplicarPedido.parse(corpo)
  return NextResponse.json(await duplicarPedido(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, dados.dataEntrega), { status: 201 })
})
