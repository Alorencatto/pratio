import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarVinculosDoTenant } from "@/lib/services/plataforma/assistente-vinculos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/assistente/vinculos — vínculos ativos do tenant. */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi()
  return NextResponse.json(await listarVinculosDoTenant(contexto.tenantId))
})
