import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaCriarConvite } from "@/lib/schemas/equipe"
import { criarConvite } from "@/lib/services/equipe"

export const POST = rota(async ({ corpo, request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  const convite = await criarConvite(contexto.tenantId, contexto.userId, esquemaCriarConvite.parse(corpo))
  const base = new URL(request.url).origin
  return NextResponse.json({ ...convite, link: `${base}/convites/${convite.token}` }, { status: 201 })
})
