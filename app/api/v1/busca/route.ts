import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaBuscaGlobal } from "@/lib/schemas/busca-global"
import { buscarNoPainel } from "@/lib/services/busca-global"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** Busca global do painel (RF-512). Tenant e papel vêm só da sessão. */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const consulta = esquemaBuscaGlobal.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(await buscarNoPainel(contexto.tenantId, contexto.papel, consulta.q))
})
