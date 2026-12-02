import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAlergenicosInsumo } from "@/lib/schemas/alergenicos"
import { sobrescreverAlergenicosDoInsumo } from "@/lib/services/alergenicos"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }
const PRIVADO = { "Cache-Control": "private, no-store" }

export const PATCH = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  return NextResponse.json(await sobrescreverAlergenicosDoInsumo(contexto.tenantId, contexto.userId, params.id, esquemaAlergenicosInsumo.parse(corpo)), { headers: PRIVADO })
})
