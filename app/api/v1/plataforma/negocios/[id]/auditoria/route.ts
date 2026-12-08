import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaAuditoriaDoNegocio } from "@/lib/schemas/plataforma-assinatura"
import { listarAuditoriaDoNegocio } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request, params }) => {
  await exigirSuperAdminNaApi()
  const url = new URL(request.url)
  const filtros = esquemaAuditoriaDoNegocio.parse({
    cursor: url.searchParams.get("cursor") ?? undefined,
    limite: url.searchParams.get("limite") ?? undefined,
  })
  return NextResponse.json(await listarAuditoriaDoNegocio(params.id, filtros.cursor, filtros.limite))
})
