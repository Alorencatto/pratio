import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { desfazerAcaoDoAssistenteNoPainel } from "@/lib/services/assistente/historico-de-acoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** POST /api/v1/assistente/acoes/[id]/desfazer — desfaz no painel com as regras do chat (#179). */
export const POST = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  return NextResponse.json(
    await desfazerAcaoDoAssistenteNoPainel(
      contexto.tenantId,
      { userId: contexto.userId, papel: contexto.papel, nome: contexto.nome },
      params.id,
    ),
  )
})
