import { NextResponse } from "next/server"

import { PAPEIS_DA_AGENDA } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaMesDaAgenda } from "@/lib/schemas/agenda"
import { obterAgendaDoMes } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DA_AGENDA)
  const filtros = esquemaMesDaAgenda.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await obterAgendaDoMes(contexto.tenantId, contexto.papel, filtros))
})
