import { NextResponse } from "next/server"

import { compararMacros, MACROS_DA_PREVIA, type ValorDePrevia } from "@/lib/domain/previa-nutricional"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaPreviaNutricional } from "@/lib/schemas/nutricao"
import { simularComposicao } from "@/lib/services/explicacao-nutricional"
import { obterCalculoNutricional } from "@/lib/services/nutricao"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

const PRIVADO = { "Cache-Control": "private, no-store" }

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = esquemaPreviaNutricional.parse(corpo)
  const [proposto, atual] = await Promise.all([
    simularComposicao(contexto.tenantId, dados),
    dados.id ? obterCalculoNutricional(contexto.tenantId, dados.id, dados.tipo) : Promise.resolve(null),
  ])
  const mapaAtual = new Map<string, ValorDePrevia>()
  for (const item of atual?.nutrientes ?? []) {
    if (!MACROS_DA_PREVIA.includes(item.chave as (typeof MACROS_DA_PREVIA)[number])) continue
    mapaAtual.set(item.chave, { valor: item.valorPorPorcao, estado: item.estado, unidade: item.unidade })
  }
  const mapaProposto = new Map<string, ValorDePrevia>()
  for (const chave of MACROS_DA_PREVIA) {
    const item = proposto?.porPorcao.get(chave)
    if (!item) continue
    mapaProposto.set(chave, { valor: item.valor?.toFixed(3) ?? null, estado: item.estado, unidade: item.unidade })
  }
  return NextResponse.json({ linhas: compararMacros(mapaAtual, mapaProposto) }, { headers: PRIVADO })
})
