import { NextResponse } from "next/server"

import { PAPEIS_DE_INTEGRACOES } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { revogarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** DELETE /api/v1/assistente/tokens-mcp/:id — revoga o token (efeito imediato). */
export const DELETE = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_INTEGRACOES)
  const resultado = await revogarTokenMcp(contexto.tenantId, contexto.userId, contexto.papel, params.id)
  return NextResponse.json(resultado)
})
