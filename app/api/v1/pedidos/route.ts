import { NextResponse, after } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaCriarPedido, esquemaFiltrosDePedidos } from "@/lib/schemas/pedido"
import { criarPedido, listarPedidos } from "@/lib/services/pedidos"
import { registrarEvento } from "@/lib/services/eventos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
const PAPEIS_LEITURA = ["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"] as const
export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_LEITURA])
  return NextResponse.json(await listarPedidos(c.tenantId, esquemaFiltrosDePedidos.parse(Object.fromEntries(new URL(request.url).searchParams)), c.papel))
})
export const POST = rota(async ({ corpo }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const pedido = await criarPedido(c.tenantId, { userId: c.userId, papel: c.papel }, esquemaCriarPedido.parse(corpo))
  
  after(() => registrarEvento(c.tenantId, "pedido_criado"))
  
  return NextResponse.json(pedido, { status: 201 })
})
