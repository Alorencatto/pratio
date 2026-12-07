import { NextResponse } from "next/server"

import { PAPEIS_DA_AGENDA, PAPEIS_QUE_EDITAM_AGENDA } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaBloqueioAgenda } from "@/lib/schemas/agenda"
import { criarBloqueio, obterFuncionamento } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DA_AGENDA)
  const funcionamento = await obterFuncionamento(contexto.tenantId)
  return NextResponse.json({ itens: funcionamento.bloqueios })
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_AGENDA)
  const criado = await criarBloqueio(contexto.tenantId, contexto.userId, esquemaBloqueioAgenda.parse(corpo))
  return NextResponse.json(criado, { status: 201 })
})
