import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { gerarCodigoDeVinculo } from "@/lib/services/plataforma/assistente-vinculos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** POST /api/v1/assistente/codigos — gera código de vínculo para o usuário da sessão. */
export const POST = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi()
  const resultado = await gerarCodigoDeVinculo(contexto.tenantId, contexto.userId)
  return NextResponse.json(resultado, { status: 201 })
})
