import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaSobrescritaNutricional, esquemaVinculoNutricional } from "@/lib/schemas/nutricao"
import { sobrescreverNutrientesDoInsumo } from "@/lib/services/insumos-nutricao"
import { vincularAlimentoReferenciaAoInsumo } from "@/lib/services/plataforma/importacao-nutricional"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> {
  id: string
}

const CABECALHOS_PRIVADOS = { "Cache-Control": "private, no-store" }

export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaVinculoNutricional.parse(corpo)
  await vincularAlimentoReferenciaAoInsumo(contexto.tenantId, params.id, dados.alimentoReferenciaId, contexto.userId)
  return NextResponse.json({ ok: true }, { headers: CABECALHOS_PRIVADOS })
})

export const PATCH = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaSobrescritaNutricional.parse(corpo)
  const nutrientes = await sobrescreverNutrientesDoInsumo(contexto.tenantId, contexto.userId, params.id, dados)
  return NextResponse.json({ ok: true, nutrientes }, { headers: CABECALHOS_PRIVADOS })
})
