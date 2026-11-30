import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaEstornoPedido } from "@/lib/schemas/pedido"
import { estornarPagamento } from "@/lib/services/pagamentos-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string; pagamentoId: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const { motivo } = esquemaEstornoPedido.parse(corpo)
  return NextResponse.json(await estornarPagamento(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, params.pagamentoId, motivo))
})
