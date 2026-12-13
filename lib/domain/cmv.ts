/**
 * CMV real × teórico (RF-908 / #189).
 *
 * Domínio puro: consumo por saldoAnterior/saldoAtual, valoração com o mesmo `c_i`
 * para real e teórico, desvio, percentuais e causas. Sem banco.
 */

import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"
import { formatarPercentual } from "@/lib/domain/rotulos"
import DecimalJs from "decimal.js"

export const TIPOS_CONSUMO_REAL = ["PRODUCAO", "SAIDA", "PERDA", "AJUSTE"] as const
export type TipoConsumoReal = (typeof TIPOS_CONSUMO_REAL)[number]

export type TipoMovimentacaoCmv = TipoConsumoReal | "ENTRADA"
export type TipoItemCmv = "INSUMO" | "PRODUTO"

export interface MovimentacaoParaCmv {
  insumoId: string | null
  tipoItem: TipoItemCmv
  tipo: TipoMovimentacaoCmv
  saldoAnterior: EntradaDecimal
  saldoAtual: EntradaDecimal
}

export interface InsumoParaValoracao {
  insumoId: string
  nome: string
  unidadeBase: string
  /** Custo unitário de referência (histórico ≤ ate ou cadastro). */
  custoBaseCentavos: EntradaDecimal
  quantidadeTeorica: EntradaDecimal
  quantidadeReal: EntradaDecimal
}

export interface CompraItemParaVariacao {
  insumoId: string
  nome: string
  quantidadeRecebida: EntradaDecimal
  precoRecebidoCentavos: number
}

export interface LinhaCmvPorInsumo {
  insumoId: string
  nome: string
  unidadeBase: string
  quantidadeTeorica: number
  quantidadeReal: number
  diferencaQuantidade: number
  diferencaCentavos: number
  custoUnitarioCentavos: number
}

export interface CausasCmv {
  perdasCentavos: number
  saidasEAjustesCentavos: number
  consumoProducaoVsTeoricoCentavos: number
  variacaoPrecoCompra: {
    insumoId: string
    nome: string
    precoUnitarioRecebidoCentavos: number
    custoReferenciaCentavos: number
    diferencaUnitariaCentavos: number
  }[]
}

export interface ResultadoCmvDominio {
  cmvTeoricoCentavos: number
  cmvRealCentavos: number
  desvioCentavos: number
  receitaBaseCentavos: number
  cmvTeoricoPercentual: string | null
  cmvRealPercentual: string | null
  desvioPercentualReceita: string | null
  porInsumo: LinhaCmvPorInsumo[]
  causas: CausasCmv
  /** Custos unitários implícitos usados (centavos por unidade base, com fração). */
  custosUnitarios: Record<string, string>
}

function ehTipoConsumo(tipo: TipoMovimentacaoCmv): tipo is TipoConsumoReal {
  return (TIPOS_CONSUMO_REAL as readonly string[]).includes(tipo)
}

/** delta = saldoAtual − saldoAnterior; negativo = saiu. */
export function deltaSaldo(saldoAnterior: EntradaDecimal, saldoAtual: EntradaDecimal): Decimal {
  return paraDecimal(saldoAtual, "Saldo atual").minus(paraDecimal(saldoAnterior, "Saldo anterior"))
}

/**
 * Quantidade consumida de uma linha: usa saldoAnterior − saldoAtual (nunca `quantidade`
 * crua — uma baixa em vários lotes gera várias linhas).
 */
export function quantidadeConsumidaDaLinha(mov: MovimentacaoParaCmv): Decimal {
  if (mov.tipoItem !== "INSUMO" || !mov.insumoId || mov.tipo === "ENTRADA") return zero()
  if (!ehTipoConsumo(mov.tipo)) return zero()
  const delta = deltaSaldo(mov.saldoAnterior, mov.saldoAtual)
  if (delta.gte(0)) return zero()
  return delta.neg()
}

/** Agrega qR_i = Σ (−delta) por insumo. */
export function agregarConsumoReal(movimentacoes: readonly MovimentacaoParaCmv[]): Map<string, Decimal> {
  const totais = new Map<string, Decimal>()
  for (const mov of movimentacoes) {
    const q = quantidadeConsumidaDaLinha(mov)
    if (q.isZero() || !mov.insumoId) continue
    totais.set(mov.insumoId, (totais.get(mov.insumoId) ?? zero()).plus(q))
  }
  return totais
}

/**
 * Agrega consumo real filtrando por tipo de movimentação (PERDA, SAIDA, …).
 */
export function agregarConsumoRealPorTipo(
  movimentacoes: readonly MovimentacaoParaCmv[],
  tipos: readonly TipoConsumoReal[],
): Map<string, Decimal> {
  const permitidos = new Set<string>(tipos)
  return agregarConsumoReal(movimentacoes.filter((m) => permitidos.has(m.tipo)))
}

/**
 * `c_i` implícito no teórico: rateia o CMV teórico pelos pesos qT_i × custoBase_i,
 * garantindo Σ (qT_i × c_i) = CMV teórico. Se qT_i = 0, usa o custoBase.
 */
export function custosUnitariosImplicitos(
  insumos: readonly InsumoParaValoracao[],
  cmvTeoricoCentavos: number,
): Map<string, Decimal> {
  const custos = new Map<string, Decimal>()
  let somaPesos = zero()
  const pesos = new Map<string, Decimal>()

  for (const item of insumos) {
    const qT = paraDecimal(item.quantidadeTeorica, `Quantidade teórica de ${item.nome}`)
    const base = paraDecimal(item.custoBaseCentavos, `Custo base de ${item.nome}`)
    if (qT.gt(0)) {
      const peso = qT.mul(base)
      pesos.set(item.insumoId, peso)
      somaPesos = somaPesos.plus(peso)
    }
  }

  const cmv = paraDecimal(cmvTeoricoCentavos, "CMV teórico")
  for (const item of insumos) {
    const qT = paraDecimal(item.quantidadeTeorica, `Quantidade teórica de ${item.nome}`)
    const base = paraDecimal(item.custoBaseCentavos, `Custo base de ${item.nome}`)
    if (qT.lte(0)) {
      custos.set(item.insumoId, base)
      continue
    }
    if (somaPesos.gt(0)) {
      // c_i = CMV × custoBase / Σ pesos  (= (CMV × peso / Σ pesos) / qT)
      custos.set(item.insumoId, cmv.mul(base).div(somaPesos))
    } else if (cmv.gt(0)) {
      // Sem custo base: rateia o CMV só pela quantidade teórica.
      const somaQ = insumos.reduce(
        (acc, i) => acc.plus(paraDecimal(i.quantidadeTeorica, "qT")),
        zero(),
      )
      custos.set(item.insumoId, somaQ.gt(0) ? cmv.div(somaQ) : zero())
    } else {
      custos.set(item.insumoId, zero())
    }
  }
  return custos
}

function arredondarCentavos(valor: Decimal): number {
  return valor.toDecimalPlaces(0, DecimalJs.ROUND_HALF_UP).toNumber()
}

function percentualOuNulo(parteCentavos: number, receitaBaseCentavos: number): string | null {
  if (receitaBaseCentavos <= 0) return null
  return formatarPercentual((parteCentavos / receitaBaseCentavos) * 100, 1)
}

function valorEmCentavos(quantidade: Decimal, custoUnitario: Decimal): Decimal {
  return quantidade.mul(custoUnitario)
}

/**
 * Calcula CMV real/teórico, desvio, tabela por insumo e causas a partir de dados já agregados.
 */
export function calcularCmvDominio(entrada: {
  cmvTeoricoCentavos: number
  receitaBaseCentavos: number
  insumos: readonly InsumoParaValoracao[]
  movimentacoes: readonly MovimentacaoParaCmv[]
  comprasItens?: readonly CompraItemParaVariacao[]
}): ResultadoCmvDominio {
  const custos = custosUnitariosImplicitos(entrada.insumos, entrada.cmvTeoricoCentavos)
  const qReal = agregarConsumoReal(entrada.movimentacoes)

  let cmvRealBruto = zero()
  const porInsumo: LinhaCmvPorInsumo[] = []

  const ids = new Set<string>([
    ...entrada.insumos.map((i) => i.insumoId),
    ...qReal.keys(),
  ])

  const meta = new Map(entrada.insumos.map((i) => [i.insumoId, i]))

  for (const id of ids) {
    const info = meta.get(id)
    const qT = paraDecimal(info?.quantidadeTeorica ?? 0, "qT")
    const qR = qReal.get(id) ?? zero()
    const c = custos.get(id) ?? paraDecimal(info?.custoBaseCentavos ?? 0, "c")
    const difQ = qR.minus(qT)
    const difCentavos = arredondarCentavos(valorEmCentavos(difQ, c))
    cmvRealBruto = cmvRealBruto.plus(valorEmCentavos(qR, c))
    if (qT.isZero() && qR.isZero()) continue
    porInsumo.push({
      insumoId: id,
      nome: info?.nome ?? id,
      unidadeBase: info?.unidadeBase ?? "",
      quantidadeTeorica: qT.toNumber(),
      quantidadeReal: qR.toNumber(),
      diferencaQuantidade: difQ.toNumber(),
      diferencaCentavos: difCentavos,
      custoUnitarioCentavos: c.toNumber(),
    })
  }

  porInsumo.sort((a, b) => Math.abs(b.diferencaCentavos) - Math.abs(a.diferencaCentavos)
    || a.nome.localeCompare(b.nome, "pt-BR"))

  const cmvRealCentavos = arredondarCentavos(cmvRealBruto)
  const desvioCentavos = cmvRealCentavos - entrada.cmvTeoricoCentavos

  const perdas = agregarConsumoRealPorTipo(entrada.movimentacoes, ["PERDA"])
  const saidas = agregarConsumoRealPorTipo(entrada.movimentacoes, ["SAIDA", "AJUSTE"])
  const producao = agregarConsumoRealPorTipo(entrada.movimentacoes, ["PRODUCAO"])

  function somarValor(mapa: Map<string, Decimal>): number {
    let total = zero()
    for (const [id, q] of mapa) {
      const c = custos.get(id) ?? paraDecimal(meta.get(id)?.custoBaseCentavos ?? 0, "c")
      total = total.plus(valorEmCentavos(q, c))
    }
    return arredondarCentavos(total)
  }

  const producaoCentavos = somarValor(producao)
  const variacaoPrecoCompra: CausasCmv["variacaoPrecoCompra"] = []
  for (const compra of entrada.comprasItens ?? []) {
    const q = paraDecimal(compra.quantidadeRecebida, "Qtde recebida")
    if (q.lte(0) || compra.precoRecebidoCentavos <= 0) continue
    const unitario = paraDecimal(compra.precoRecebidoCentavos, "Preço recebido").div(q)
    const c = custos.get(compra.insumoId)
      ?? paraDecimal(meta.get(compra.insumoId)?.custoBaseCentavos ?? 0, "c")
    const dif = unitario.minus(c)
    if (dif.lte(0)) continue
    variacaoPrecoCompra.push({
      insumoId: compra.insumoId,
      nome: compra.nome,
      precoUnitarioRecebidoCentavos: unitario.toNumber(),
      custoReferenciaCentavos: c.toNumber(),
      diferencaUnitariaCentavos: dif.toNumber(),
    })
  }
  variacaoPrecoCompra.sort((a, b) => b.diferencaUnitariaCentavos - a.diferencaUnitariaCentavos)

  const custosUnitarios: Record<string, string> = {}
  for (const [id, c] of custos) custosUnitarios[id] = c.toString()

  return {
    cmvTeoricoCentavos: entrada.cmvTeoricoCentavos,
    cmvRealCentavos,
    desvioCentavos,
    receitaBaseCentavos: entrada.receitaBaseCentavos,
    cmvTeoricoPercentual: percentualOuNulo(entrada.cmvTeoricoCentavos, entrada.receitaBaseCentavos),
    cmvRealPercentual: percentualOuNulo(cmvRealCentavos, entrada.receitaBaseCentavos),
    desvioPercentualReceita: percentualOuNulo(desvioCentavos, entrada.receitaBaseCentavos),
    porInsumo,
    causas: {
      perdasCentavos: somarValor(perdas),
      saidasEAjustesCentavos: somarValor(saidas),
      consumoProducaoVsTeoricoCentavos: producaoCentavos - entrada.cmvTeoricoCentavos,
      variacaoPrecoCompra,
    },
    custosUnitarios,
  }
}

export const MOTIVO_SEM_ESTOQUE =
  "O CMV real usa o estoque. Ative o módulo Estoque e registre produção, perdas e compras para comparar."

export const MOTIVO_SEM_MOVIMENTACAO =
  "Sem movimentação de estoque no período para calcular o CMV real."

export const AVISO_PERIODO_CURTO =
  "Períodos curtos (menos de 7 dias) podem distorcer o CMV: produção num dia e entrega em outro. Prefira 7 dias ou mais."

export const AVISO_SEM_PEDIDOS = "Nenhum pedido no período"

export const AVISO_SEM_COMPRAS = "Nenhuma compra recebida no período"

export function avisoProdutoSemFicha(nome: string): string {
  return `Produto vendido sem ficha técnica (custo zero): ${nome}.`
}

export function avisoInsumoSemSaidaReal(nome: string): string {
  return `Insumo com consumo teórico e nenhuma saída real: ${nome}. Provável baixa não lançada.`
}
