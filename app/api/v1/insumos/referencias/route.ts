import { NextResponse } from "next/server"
import { z } from "zod"

import { buscarReferenciasNutricionais } from "@/lib/services/plataforma/importacao-nutricional"
import { rota } from "@/lib/http/rota"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirNutricaoNaApi()
  const busca = z.string().trim().max(80).optional().parse(new URL(request.url).searchParams.get("busca") ?? undefined)
  const referencias = await buscarReferenciasNutricionais(contexto.tenantId, busca)
  return NextResponse.json({ referencias }, { headers: { "Cache-Control": "private, no-store" } })
})
