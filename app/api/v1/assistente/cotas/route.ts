import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { consultarCotaDoAssistente } from "@/lib/services/assistente/cota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/assistente/cotas — saldo de créditos do mês para o painel (#180). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  return NextResponse.json(await consultarCotaDoAssistente(contexto.tenantId), {
    headers: { "Cache-Control": "no-store" },
  })
})
