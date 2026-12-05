import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaQueryUsoAssistente } from "@/lib/schemas/assistente"
import { consultarUsoDoAssistente } from "@/lib/services/assistente/uso"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const filtros = esquemaQueryUsoAssistente.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await consultarUsoDoAssistente(contexto.tenantId, filtros), {
    headers: { "Cache-Control": "no-store" },
  })
})
