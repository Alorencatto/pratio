import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaFiltrosDeNegocios } from "@/lib/schemas/plataforma-assinatura"
import { listarNegocios } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  await exigirSuperAdminNaApi()
  const url = new URL(request.url)
  const filtros = esquemaFiltrosDeNegocios.parse(Object.fromEntries(url.searchParams))
  return NextResponse.json(await listarNegocios(filtros))
})
