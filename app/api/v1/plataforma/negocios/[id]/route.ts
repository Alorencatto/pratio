import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterNegocioPlataforma } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ params }) => {
  await exigirSuperAdminNaApi()
  return NextResponse.json(await obterNegocioPlataforma(params.id))
})
