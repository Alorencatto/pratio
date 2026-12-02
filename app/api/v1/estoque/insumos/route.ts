import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaListaEstoque, esquemaMinimoEstoque } from "@/lib/schemas/estoque"
import { listarEstoqueDeInsumos, salvarMinimoDeInsumo } from "@/lib/services/estoque-insumos"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const filtros = esquemaListaEstoque.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarEstoqueDeInsumos(tenantId, filtros))
})
export const PATCH = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirEstoqueNaApi()
  return NextResponse.json(await salvarMinimoDeInsumo(tenantId, userId, esquemaMinimoEstoque.parse(corpo)))
})
