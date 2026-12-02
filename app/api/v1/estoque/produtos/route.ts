import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaListaEstoque, esquemaMinimoProduto } from "@/lib/schemas/estoque"
import { listarEstoqueDeProdutos, salvarMinimoDeProduto } from "@/lib/services/estoque-produtos"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const filtros = esquemaListaEstoque.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarEstoqueDeProdutos(tenantId, filtros))
})
export const PATCH = rota(async ({ corpo }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const { produtoId, minimo } = esquemaMinimoProduto.parse(corpo)
  return NextResponse.json(await salvarMinimoDeProduto(tenantId, produtoId, minimo))
})
