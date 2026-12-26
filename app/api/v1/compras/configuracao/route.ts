import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaConfiguracaoPesquisaMercado } from "@/lib/schemas/pesquisa-mercado"
import { salvarConfiguracaoPesquisaMercado } from "@/lib/services/configuracao-pesquisa-mercado"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const PUT = rota(async ({ corpo }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaConfiguracaoPesquisaMercado.parse(corpo)
  return NextResponse.json(await salvarConfiguracaoPesquisaMercado(tenantId, dados))
})
