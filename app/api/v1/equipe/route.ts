import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { listarEquipe } from "@/lib/services/equipe"
import { esquemaFiltrosEquipe } from "@/lib/schemas/equipe"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  return NextResponse.json(await listarEquipe(contexto.tenantId, esquemaFiltrosEquipe.parse(Object.fromEntries(new URL(request.url).searchParams))))
})

