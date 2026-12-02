import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { resumirEtiquetasDoCardapio } from "@/lib/services/rotulagem-do-cardapio"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi()
  const resumo = await resumirEtiquetasDoCardapio(contexto.tenantId, params.id)
  return NextResponse.json(resumo, { headers: { "Cache-Control": "private, no-store" } })
})
