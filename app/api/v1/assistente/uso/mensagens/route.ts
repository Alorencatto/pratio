import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaQueryMensagensAssistente } from "@/lib/schemas/assistente"
import { listarMensagensDoAssistente } from "@/lib/services/assistente/uso"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const filtros = esquemaQueryMensagensAssistente.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarMensagensDoAssistente(contexto.tenantId, filtros), {
    headers: { "Cache-Control": "no-store" },
  })
})
