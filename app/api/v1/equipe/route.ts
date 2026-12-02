import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { listarEquipe } from "@/lib/services/equipe"

export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  return NextResponse.json(await listarEquipe(contexto.tenantId))
})

