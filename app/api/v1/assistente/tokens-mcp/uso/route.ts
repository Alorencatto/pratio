import { NextResponse } from "next/server"

import { PAPEIS_DE_INTEGRACOES } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { listarUsoRecenteMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/assistente/tokens-mcp/uso — últimas chamadas MCP do tenant (sem payload). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_INTEGRACOES)
  return NextResponse.json(
    await listarUsoRecenteMcp(contexto.tenantId, contexto.userId, contexto.papel),
  )
})
