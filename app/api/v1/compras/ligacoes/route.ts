import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosLigacoes, esquemaLigacaoInsumoMercado } from "@/lib/schemas/compras-mercado"
import { listarLigacoesDeMercado, salvarLigacaoDeMercado } from "@/lib/services/compras-mercado"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const filtros = esquemaFiltrosLigacoes.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarLigacoesDeMercado(tenantId, filtros))
})

export const PUT = rota(async ({ corpo }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaLigacaoInsumoMercado.parse(corpo)
  return NextResponse.json(await salvarLigacaoDeMercado(tenantId, dados))
})
