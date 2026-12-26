import { NextResponse } from "next/server"

import { limitar } from "@/lib/auth/rate-limit"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaSubmissaoPesquisaMercado } from "@/lib/schemas/pesquisa-mercado"
import { lerConfiguracaoPesquisaMercado } from "@/lib/services/configuracao-pesquisa-mercado"
import { pesquisarPrecosMercado } from "@/lib/services/plataforma/pesquisar-precos-mercado"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const maxDuration = 180

export const POST = rota(async ({ corpo }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaSubmissaoPesquisaMercado.parse(corpo ?? {})
  const configuracao = await lerConfiguracaoPesquisaMercado(tenantId)
  const alimentos = dados.alimentos.length ? dados.alimentos : configuracao.alimentos
  if (!alimentos.length) {
    throw new ErroDeNegocio(422, "SEM_ALIMENTOS", "Informe os alimentos da pesquisa ou salve uma lista padrão nas configurações.")
  }
  const limite = limitar(`pesquisa-mercado:${tenantId}`, { max: 1, janelaMs: 60_000 })
  if (!limite.ok) {
    throw new ErroDeNegocio(429, "PESQUISA_RECENTE", "Aguarde um minuto entre pesquisas.", {
      headers: { "Retry-After": String(limite.retryAfterSegundos) },
    })
  }
  return NextResponse.json(await pesquisarPrecosMercado({ ...configuracao, alimentos }))
})
