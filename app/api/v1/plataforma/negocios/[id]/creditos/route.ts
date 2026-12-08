import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaConsumoCreditosDoNegocio } from "@/lib/schemas/plataforma-assinatura"
import { obterConsumoCreditosDoNegocio } from "@/lib/services/plataforma/creditos-do-negocio"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request, params }) => {
  await exigirSuperAdminNaApi()
  const url = new URL(request.url)
  const filtros = esquemaConsumoCreditosDoNegocio.parse({
    cursor: url.searchParams.get("cursor") ?? undefined,
    limite: url.searchParams.get("limite") ?? undefined,
  })
  return NextResponse.json(
    await obterConsumoCreditosDoNegocio(params.id, { cursor: filtros.cursor, limite: filtros.limite }),
    { headers: { "Cache-Control": "no-store" } },
  )
})
