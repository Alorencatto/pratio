/**
 * Custo e margem realizados por ordem e por produto (#205).
 * Domínio puro: custo do lote, rateio, margens e causas do desvio. Sem banco.
 */

import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"
import { margemReal } from "@/lib/domain/preco"
import DecimalJs from "decimal.js"

export const CAUSAS_DESVIO = ["PERDA", "PRECO_COMPRA", "RENDIMENTO", "CONSUMO"] as const
export type CausaDesvio = (typeof CAUSAS_DESVIO)[number]

export const ROTULO_CAUSA_DESVIO: Record<CausaDesvio, string> = {
  PERDA: "Perda",
  PRECO_COMPRA: "Preço de compra",
  RENDIMENTO: "Rendimento",
  CONSUMO: "Consumo",
}

export function arredondarCentavos(valor: Decimal): number {
  return valor.toDecimalPlaces(0, DecimalJs.ROUND_HALF_UP).toNumber()
}

export interface CompraDoLote {
  quantidade: EntradaDecimal
  precoTotalCentavos: number
  quantidadeRecebida: EntradaDecimal | null
  precoRecebidoCentavos: number | null
}

export interface CustoDoLote {
  custoUnitarioCentavos: Decimal
  usouCustoCadastrado: boolean
}

/** Custo por unidade base do lote: compra recebida ou custo cadastrado do insumo. */
export function custoUnitarioDoLote(
  compra: CompraDoLote | null,
  custoCadastradoCentavos: EntradaDecimal,
): CustoDoLote {
  const cadastrado = paraDecimal(custoCadastradoCentavos, "Custo cadastrado")
  if (!compra) return { custoUnitarioCentavos: cadastrado, usouCustoCadastrado: true }

  const quantidadeRecebida = compra.quantidadeRecebida === null
    ? null
    : paraDecimal(compra.quantidadeRecebida, "Quantidade recebida")
  const quantidade = quantidadeRecebida && quantidadeRecebida.gt(0)
    ? quantidadeRecebida
    : paraDecimal(compra.quantidade, "Quantidade da compra")
  const preco = compra.precoRecebidoCentavos !== null && compra.precoRecebidoCentavos > 0
    ? compra.precoRecebidoCentavos
    : compra.precoTotalCentavos
  if (quantidade.lte(0) || preco <= 0) {
    return { custoUnitarioCentavos: cadastrado, usouCustoCadastrado: true }
  }
  return {
    custoUnitarioCentavos: paraDecimal(preco, "Preço da compra").div(quantidade),
    usouCustoCadastrado: false,
  }
}

export interface LinhaConsumoRealizado {
  ordemProducaoId: string | null
  dataCivil: string
  insumoId: string
  tipo: "PRODUCAO" | "PERDA" | "SAIDA" | "AJUSTE"
  quantidade: EntradaDecimal
  custoUnitarioCentavos: EntradaDecimal
  custoCadastradoCentavos: EntradaDecimal
  usouCustoCadastrado: boolean
}

export interface ItemDaOrdemParaCusto {
  produtoId: string
  nome: string
  qtdeProduzida: number
  precoVendaCentavos: number
  custoPlanejadoUnitarioCentavos: number
  custoMaoDeObraCentavos: number
  custoIndiretoCentavos: number
  consumoUnitario: { insumoId: string; quantidade: EntradaDecimal }[]
}

export interface OrdemParaCusto {
  id: string
  data: string
  itens: ItemDaOrdemParaCusto[]
  rendimentos: { qtdeEsperada: EntradaDecimal; qtdeReal: EntradaDecimal }[]
}

export interface CustoRealizadoDaOrdem {
  ordemProducaoId: string
  data: string
  custoPlanejadoCentavos: number
  custoRealizadoCentavos: number
  perdasCentavos: number
  usouCustoCadastrado: boolean
  causas: CausaDesvio[]
}

export interface CustoRealizadoDoProduto {
  produtoId: string
  nome: string
  quantidade: number
  receitaCentavos: number
  custoPlanejadoUnitarioCentavos: number
  custoRealizadoUnitarioCentavos: number | null
  margemPlanejadaPercent: number | null
  margemRealizadaPercent: number | null
  usouCustoCadastrado: boolean
  causas: CausaDesvio[]
}

export interface ResultadoCustoRealizado {
  ordens: CustoRealizadoDaOrdem[]
  produtos: CustoRealizadoDoProduto[]
  somaOrdensCentavos: number
  naoAtribuidoCentavos: number
  totalRealizadoCentavos: number
}

export function valorDaLinha(linha: LinhaConsumoRealizado): Decimal {
  return paraDecimal(linha.quantidade, "Quantidade").mul(
    paraDecimal(linha.custoUnitarioCentavos, "Custo unitário"),
  )
}

export function ordemDaPerda(
  linha: LinhaConsumoRealizado,
  ordensPorData: Map<string, string>,
): string | null {
  if (linha.ordemProducaoId) return linha.ordemProducaoId
  if (linha.tipo === "PERDA") return ordensPorData.get(linha.dataCivil) ?? null
  return null
}

function rendimentoDesviou(rendimentos: OrdemParaCusto["rendimentos"]): boolean {
  return rendimentos.some((r) => {
    const esperado = paraDecimal(r.qtdeEsperada, "Rendimento esperado")
    const real = paraDecimal(r.qtdeReal, "Rendimento real")
    if (esperado.lte(0)) return false
    return real.minus(esperado).abs().div(esperado).gt(0.01)
  })
}

export function causasDaOrdem(
  ordem: OrdemParaCusto,
  linhas: LinhaConsumoRealizado[],
  perdasCentavos: number,
): CausaDesvio[] {
  const causas: CausaDesvio[] = []
  if (perdasCentavos > 0) causas.push("PERDA")
  const precoDiferente = linhas.some((linha) => {
    if (linha.usouCustoCadastrado) return false
    return !paraDecimal(linha.custoUnitarioCentavos, "Custo do lote")
      .eq(paraDecimal(linha.custoCadastradoCentavos, "Custo cadastrado"))
  })
  if (precoDiferente) causas.push("PRECO_COMPRA")
  if (rendimentoDesviou(ordem.rendimentos)) causas.push("RENDIMENTO")

  const planejado = new Map<string, Decimal>()
  for (const item of ordem.itens) {
    for (const consumo of item.consumoUnitario) {
      const q = paraDecimal(consumo.quantidade, "Consumo unitário").mul(item.qtdeProduzida)
      planejado.set(consumo.insumoId, (planejado.get(consumo.insumoId) ?? zero()).plus(q))
    }
  }
  const real = new Map<string, Decimal>()
  for (const linha of linhas) {
    if (linha.tipo === "PERDA") continue
    real.set(linha.insumoId, (real.get(linha.insumoId) ?? zero()).plus(paraDecimal(linha.quantidade, "Qtde")))
  }
  const ids = new Set([...planejado.keys(), ...real.keys()])
  const consumoDiferente = [...ids].some((id) => {
    const p = planejado.get(id) ?? zero()
    const r = real.get(id) ?? zero()
    return p.minus(r).abs().gt(0.0005)
  })
  if (consumoDiferente) causas.push("CONSUMO")
  return causas
}

/** Rateia `total` em centavos pelos pesos, preservando a soma. */
export function ratearCentavos(total: number, pesos: readonly number[]): number[] {
  if (pesos.length === 0) return []
  const somaPesos = pesos.reduce((s, p) => s + Math.max(0, p), 0)
  if (somaPesos <= 0) {
    const base = Math.trunc(total / pesos.length)
    const partes = pesos.map(() => base)
    partes[partes.length - 1] += total - base * pesos.length
    return partes
  }
  const brutos = pesos.map((p) => (total * Math.max(0, p)) / somaPesos)
  const partes = brutos.map((v) => Math.floor(v))
  let resto = total - partes.reduce((s, v) => s + v, 0)
  const ordem = brutos
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (const item of ordem) {
    if (resto === 0) break
    partes[item.i] += resto > 0 ? 1 : -1
    resto += resto > 0 ? -1 : 1
  }
  return partes
}

export function margemSobreCusto(
  precoCentavos: number,
  custoCentavos: number,
  taxaPercent: number,
  impostoPercent: number,
): number {
  return margemReal(precoCentavos, custoCentavos, taxaPercent, impostoPercent)
}
