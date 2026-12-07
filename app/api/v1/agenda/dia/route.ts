import { NextResponse } from "next/server"

import { PAPEIS_DA_AGENDA } from "@/lib/domain/permissoes"
import type { ISODateString } from "@/lib/domain/datas"
import { rota } from "@/lib/http/rota"
import { esquemaDiaDaAgenda } from "@/lib/schemas/agenda"
import { obterDiaDaAgenda } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DA_AGENDA)
  const { data } = esquemaDiaDaAgenda.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await obterDiaDaAgenda(contexto.tenantId, contexto.papel, data as ISODateString))
})
