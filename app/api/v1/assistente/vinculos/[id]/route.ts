import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaToggleResumo } from "@/lib/schemas/assistente"
import { alterarResumoDiario, revogarVinculo } from "@/lib/services/plataforma/assistente-vinculos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** PATCH /api/v1/assistente/vinculos/:id — liga/desliga resumo diário. */
export const PATCH = rota(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const { resumoDiarioAtivo } = esquemaToggleResumo.parse(corpo)
  return NextResponse.json(await alterarResumoDiario(contexto.tenantId, contexto.userId, params.id, resumoDiarioAtivo))
})

/** DELETE /api/v1/assistente/vinculos/:id — revoga o vínculo. */
export const DELETE = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  await revogarVinculo(contexto.tenantId, contexto.userId, params.id)
  return NextResponse.json({ ok: true })
})
