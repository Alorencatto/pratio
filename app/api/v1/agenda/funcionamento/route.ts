import { NextResponse } from "next/server"

import { PAPEIS_DA_AGENDA, PAPEIS_QUE_EDITAM_AGENDA } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFuncionamento } from "@/lib/schemas/agenda"
import { obterFuncionamento, salvarFuncionamento } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DA_AGENDA)
  return NextResponse.json(await obterFuncionamento(contexto.tenantId))
})

export const PUT = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_AGENDA)
  const dados = esquemaFuncionamento.parse(corpo)
  return NextResponse.json(await salvarFuncionamento(contexto.tenantId, contexto.userId, dados))
})
