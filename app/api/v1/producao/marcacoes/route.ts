import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaSalvarMarcacaoProducao } from "@/lib/schemas/marcacao-producao"
import { salvarMarcacaoProducao } from "@/lib/services/marcacoes-producao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** RF-509: grava a marcação leve de produzido (sem Estoque, sem baixa). */
export const PUT = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const dados = esquemaSalvarMarcacaoProducao.parse(corpo)
  return NextResponse.json(
    await salvarMarcacaoProducao(contexto.tenantId, contexto.userId, contexto.papel, dados),
  )
})
