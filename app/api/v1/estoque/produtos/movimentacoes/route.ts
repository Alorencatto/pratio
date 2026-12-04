import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaHistoricoProduto, esquemaMovimentacaoProduto } from "@/lib/schemas/estoque"
import { listarHistoricoDeProduto, movimentarProduto } from "@/lib/services/estoque-produtos"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const { produtoId, cursor, limite } = esquemaHistoricoProduto.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarHistoricoDeProduto(tenantId, produtoId, cursor, limite))
})
export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirEstoqueNaApi()
  const dados = esquemaMovimentacaoProduto.parse(corpo)
  return NextResponse.json(await movimentarProduto(tenantId, userId, dados), { status: 201 })
})
