import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizacaoMercado } from "@/lib/schemas/compras-mercado"
import { alimentosDaSelecaoDeCompras } from "@/lib/services/compras-mercado-selecao"
import { executarColetaDirecionadaDeMercados } from "@/lib/services/plataforma/coleta-mercados-direcionada"
import { solicitarAtualizacaoManualDeMercados } from "@/lib/services/plataforma/coleta-mercados-manual"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const maxDuration = 300

export const POST = rota(async ({ corpo }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaAtualizacaoMercado.parse(corpo ?? {})
  if (dados.alimento || dados.listaId) {
    const alimentos = await alimentosDaSelecaoDeCompras(tenantId, dados)
    return NextResponse.json(await executarColetaDirecionadaDeMercados({ alimentos }))
  }
  return NextResponse.json(await solicitarAtualizacaoManualDeMercados())
})
