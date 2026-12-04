import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaHistoricoEstoque, esquemaMovimentacaoManual } from "@/lib/schemas/estoque"
import { listarMovimentacoesDeInsumo, registrarMovimentacaoManual } from "@/lib/services/estoque-insumos"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const { insumoId, cursor, limite } = esquemaHistoricoEstoque.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarMovimentacoesDeInsumo(tenantId, insumoId, cursor, limite))
})
export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirEstoqueNaApi()
  const dados = esquemaMovimentacaoManual.parse(corpo)
  return NextResponse.json(await registrarMovimentacaoManual(tenantId, userId, dados), { status: 201 })
})
