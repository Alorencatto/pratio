import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaDescontoDoPedido } from "@/lib/schemas/pedido"
import { aplicarDesconto } from "@/lib/services/pagamentos-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const dados = esquemaDescontoDoPedido.parse(corpo)
  return NextResponse.json(await aplicarDesconto(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, dados.desconto, dados.motivo))
})
