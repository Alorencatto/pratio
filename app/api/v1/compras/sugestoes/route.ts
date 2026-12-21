import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaSugestoesProduto } from "@/lib/schemas/compras-mercado"
import { sugerirProdutosDoMercado } from "@/lib/services/compras-mercado"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const filtros = esquemaSugestoesProduto.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await sugerirProdutosDoMercado(tenantId, filtros.insumoId, filtros.fonteId))
})
