import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaCancelamentoPedido } from "@/lib/schemas/pedido"
import { cancelarPedido } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const { motivo } = esquemaCancelamentoPedido.parse(corpo)
  await cancelarPedido(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, motivo)
  return NextResponse.json({ ok: true })
})
