import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterProntidaoRotulo } from "@/lib/services/rotulagem"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }
const PRIVADO = { "Cache-Control": "private, no-store" }

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi()
  return NextResponse.json(await obterProntidaoRotulo(contexto.tenantId, params.id), { headers: PRIVADO })
})
