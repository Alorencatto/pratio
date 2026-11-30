import { NextResponse } from "next/server"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizarPedido } from "@/lib/schemas/pedido"
import { atualizarPedido, obterPedido } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"])
  const pedido = await obterPedido(c.tenantId, params.id, c.papel)
  if (!pedido) throw naoEncontrado("Pedido")
  return NextResponse.json(pedido)
})
export const PUT = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  await atualizarPedido(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, esquemaAtualizarPedido.parse(corpo))
  return NextResponse.json({ ok: true })
})
