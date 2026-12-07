import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaQueryAcoesAssistentePainel } from "@/lib/schemas/assistente"
import { listarAcoesDoAssistente } from "@/lib/services/assistente/historico-de-acoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/assistente/acoes — histórico de ações do bot no painel (#179). */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const filtros = esquemaQueryAcoesAssistentePainel.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(
    await listarAcoesDoAssistente(
      contexto.tenantId,
      { userId: contexto.userId, papel: contexto.papel, nome: contexto.nome },
      filtros,
    ),
    { headers: { "Cache-Control": "no-store" } },
  )
})
