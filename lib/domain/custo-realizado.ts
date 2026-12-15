/**
 * Custo e margem realizados por ordem/produto (#205).
 * Valoração: custo do lote (CompraItem) quando existir; senão custo de cadastro (sinalizado).
 */

import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"
import { margemReal } from "@/lib/domain/preco"
import DecimalJs from "decimal.js"

export type CausaDesvioMargem = "perda" | "preco_compra" | "rendimento" | "sem_compra"

export type MovimentacaoParaCustoRealizado = {
  ordemProducaoId: string | null
  insumoId: string
  tipo: "PRODUCAO" | "PERDA" | "AJUSTE" | "SAIDA"
  saldoAnterior: EntradaDecimal
  saldoAtual: EntradaDecimal
  loteId: string | null
}

export type ItemOrdemParaMargem = {
  ordemProducaoId: string
  produtoId: string
  nome: string
  quantidadeProduzida: number
  /** Custo planejado unitário (ficha) em centavos. */
  custoPlanejadoUnitarioCentavos: number
  precoVendaCentavos: number
}

export type CustoRealizadoDaOrdem = {
  ordemProducaoId: string
  custoRealizadoCentavos: number
  custoPlanejadoCentavos: number
  usouCustoCadastro: boolean
  causas: CausaDesvioMargem[]
}

export type MargemRealizadaDoProduto = {
  produtoId: string
  nome: string
  quantidade: number
  custoPlanejadoCentavos: number
  custoRealizadoCentavos: number
  margemPlanejadaPercent: number
  margemRealizadaPercent: number
  usouCustoCadastro: boolean
  causas: CausaDesvioMargem[]
}

function arredondarCentavos(valor: Decimal): number {
  return valor.toDecimalPlaces(0, DecimalJs.ROUND_HALF_UP).toNumber()
}

export function quantidadeConsumida(saldoAnterior: EntradaDecimal, saldoAtual: EntradaDecimal): Decimal {
  const delta = paraDecimal(saldoAtual, "Saldo atual").minus(paraDecimal(saldoAnterior, "Saldo anterior"))
  return delta.gte(0) ? zero() : delta.neg()
}

/** Custo unitário do lote: preço recebido ou total ÷ quantidade; null se sem compra. */
export function custoUnitarioDoLote(entrada: {
  quantidade: EntradaDecimal
  precoTotalCentavos: number
  quantidadeRecebida?: EntradaDecimal | null
  precoRecebidoCentavos?: number | null
}): number | null {
  const qRecebida = entrada.quantidadeRecebida
  const pRecebido = entrada.precoRecebidoCentavos
  if (qRecebida !== null && qRecebida !== undefined && pRecebido !== null && pRecebido !== undefined && paraDecimal(qRecebida, "Qtde recebida").gt(0) && pRecebido > 0) {
    return paraDecimal(pRecebido, "Preço recebido").div(paraDecimal(qRecebida, "Qtde recebida")).toNumber()
  }
  const q = paraDecimal(entrada.quantidade, "Quantidade compra")
  if (q.lte(0) || entrada.precoTotalCentavos <= 0) return null
  return paraDecimal(entrada.precoTotalCentavos, "Preço total").div(q).toNumber()
}

/**
 * Custo de uma movimentação: quantidade × (custo do lote ou cadastro).
 * Retorna também se usou cadastro (sem compra no lote).
 */
export function valorizarConsumo(entrada: {
  quantidade: EntradaDecimal
  custoLoteCentavos: number | null
  custoCadastroCentavos: EntradaDecimal
}): { centavos: Decimal; usouCadastro: boolean } {
  const q = paraDecimal(entrada.quantidade, "Quantidade")
  if (q.lte(0)) return { centavos: zero(), usouCadastro: false }
  if (entrada.custoLoteCentavos !== null && entrada.custoLoteCentavos !== undefined && entrada.custoLoteCentavos > 0) {
    return { centavos: q.mul(entrada.custoLoteCentavos), usouCadastro: false }
  }
  return {
    centavos: q.mul(paraDecimal(entrada.custoCadastroCentavos, "Custo cadastro")),
    usouCadastro: true,
  }
}

const TIPOS_CUSTO = new Set(["PRODUCAO", "PERDA", "AJUSTE", "SAIDA"])

/** Valor total de todas as movimentações (mesmo critério do CMV real por lote). */
export function somarCustoDasMovimentacoes(
  movimentacoes: readonly MovimentacaoParaCustoRealizado[],
  lotes: ReadonlyMap<string, number | null>,
  cadastro: ReadonlyMap<string, EntradaDecimal>,
): { totalCentavos: number; usouCustoCadastro: boolean } {
  let total = zero()
  let usouCadastro = false
  for (const mov of movimentacoes) {
    if (!TIPOS_CUSTO.has(mov.tipo)) continue
    const q = quantidadeConsumida(mov.saldoAnterior, mov.saldoAtual)
    if (q.isZero()) continue
    const custoLote = mov.loteId ? (lotes.get(mov.loteId) ?? null) : null
    const v = valorizarConsumo({
      quantidade: q,
      custoLoteCentavos: custoLote,
      custoCadastroCentavos: cadastro.get(mov.insumoId) ?? 0,
    })
    total = total.plus(v.centavos)
    if (v.usouCadastro) usouCadastro = true
  }
  return { totalCentavos: arredondarCentavos(total), usouCustoCadastro: usouCadastro }
}

/** Agrega custo realizado por ordem a partir das movimentações com lote/cadastro. */
export function agregarCustoRealizadoPorOrdem(
  movimentacoes: readonly MovimentacaoParaCustoRealizado[],
  lotes: ReadonlyMap<string, number | null>,
  cadastro: ReadonlyMap<string, EntradaDecimal>,
  planejadoPorOrdem: ReadonlyMap<string, number>,
  /** Custo de cadastro por insumo — usado para detectar desvio de preço de compra. */
  opcoes?: {
    rendimentosComDesvio?: ReadonlySet<string>
  },
): CustoRealizadoDaOrdem[] {
  const porOrdem = new Map<string, {
    realizado: Decimal
    usouCadastro: boolean
    temPerda: boolean
    temSemCompra: boolean
    temPrecoCompra: boolean
  }>()

  for (const mov of movimentacoes) {
    if (!mov.ordemProducaoId) continue
    if (mov.tipo !== "PRODUCAO" && mov.tipo !== "PERDA" && mov.tipo !== "AJUSTE") continue
    const q = quantidadeConsumida(mov.saldoAnterior, mov.saldoAtual)
    if (q.isZero()) continue
    const custoLote = mov.loteId ? (lotes.get(mov.loteId) ?? null) : null
    const custoCad = cadastro.get(mov.insumoId) ?? 0
    const { centavos, usouCadastro } = valorizarConsumo({
      quantidade: q,
      custoLoteCentavos: custoLote,
      custoCadastroCentavos: custoCad,
    })
    const atual = porOrdem.get(mov.ordemProducaoId) ?? {
      realizado: zero(),
      usouCadastro: false,
      temPerda: false,
      temSemCompra: false,
      temPrecoCompra: false,
    }
    atual.realizado = atual.realizado.plus(centavos)
    if (usouCadastro) {
      atual.usouCadastro = true
      atual.temSemCompra = true
    } else if (custoLote !== null && custoLote !== undefined && custoLote > 0) {
      const base = paraDecimal(custoCad, "cadastro").toNumber()
      if (base > 0 && Math.abs(custoLote - base) / base > 0.02) {
        atual.temPrecoCompra = true
      }
    }
    if (mov.tipo === "PERDA" || mov.tipo === "AJUSTE") atual.temPerda = true
    porOrdem.set(mov.ordemProducaoId, atual)
  }

  return [...porOrdem.entries()].map(([ordemProducaoId, dados]) => {
    const causas: CausaDesvioMargem[] = []
    if (dados.temPerda) causas.push("perda")
    if (dados.temPrecoCompra) causas.push("preco_compra")
    if (dados.temSemCompra) causas.push("sem_compra")
    if (opcoes?.rendimentosComDesvio?.has(ordemProducaoId)) causas.push("rendimento")
    return {
      ordemProducaoId,
      custoRealizadoCentavos: arredondarCentavos(dados.realizado),
      custoPlanejadoCentavos: Math.round(planejadoPorOrdem.get(ordemProducaoId) ?? 0),
      usouCustoCadastro: dados.usouCadastro,
      causas,
    }
  })
}

/** Rateia o custo da ordem pelos produtos produzidos (proporcional ao planejado). */
export function agregarMargemRealizadaPorProduto(
  itens: readonly ItemOrdemParaMargem[],
  custosOrdem: readonly CustoRealizadoDaOrdem[],
  taxaPercent: number,
  impostoPercent: number,
): MargemRealizadaDoProduto[] {
  const custoPorOrdem = new Map(custosOrdem.map((c) => [c.ordemProducaoId, c]))
  const itensPorOrdem = new Map<string, ItemOrdemParaMargem[]>()
  for (const item of itens) {
    const lista = itensPorOrdem.get(item.ordemProducaoId) ?? []
    lista.push(item)
    itensPorOrdem.set(item.ordemProducaoId, lista)
  }

  type Acc = {
    produtoId: string
    nome: string
    quantidade: number
    receitaCentavos: number
    custoPlanejadoCentavos: number
    custoRealizadoCentavos: number
    usouCustoCadastro: boolean
    causas: Set<CausaDesvioMargem>
  }
  const porProduto = new Map<string, Acc>()

  for (const [ordemId, itensDaOrdem] of itensPorOrdem) {
    const custoOrdem = custoPorOrdem.get(ordemId)
    const planejadoTotal = itensDaOrdem.reduce(
      (s, i) => s + i.custoPlanejadoUnitarioCentavos * i.quantidadeProduzida,
      0,
    )
    const realizadoTotal = custoOrdem?.custoRealizadoCentavos ?? Math.round(planejadoTotal)
    const nItens = itensDaOrdem.filter((i) => i.quantidadeProduzida > 0).length || 1

    for (const item of itensDaOrdem) {
      if (item.quantidadeProduzida <= 0) continue
      const peso = planejadoTotal > 0
        ? (item.custoPlanejadoUnitarioCentavos * item.quantidadeProduzida) / planejadoTotal
        : 1 / nItens
      const atual = porProduto.get(item.produtoId) ?? {
        produtoId: item.produtoId,
        nome: item.nome,
        quantidade: 0,
        receitaCentavos: 0,
        custoPlanejadoCentavos: 0,
        custoRealizadoCentavos: 0,
        usouCustoCadastro: false,
        causas: new Set<CausaDesvioMargem>(),
      }
      atual.quantidade += item.quantidadeProduzida
      atual.receitaCentavos += item.precoVendaCentavos * item.quantidadeProduzida
      atual.custoPlanejadoCentavos += Math.round(item.custoPlanejadoUnitarioCentavos * item.quantidadeProduzida)
      atual.custoRealizadoCentavos += Math.round(realizadoTotal * peso)
      if (custoOrdem?.usouCustoCadastro) atual.usouCustoCadastro = true
      for (const c of custoOrdem?.causas ?? []) atual.causas.add(c)
      porProduto.set(item.produtoId, atual)
    }
  }

  return [...porProduto.values()]
    .map((p) => ({
      produtoId: p.produtoId,
      nome: p.nome,
      quantidade: p.quantidade,
      custoPlanejadoCentavos: p.custoPlanejadoCentavos,
      custoRealizadoCentavos: p.custoRealizadoCentavos,
      margemPlanejadaPercent: margemReal(p.receitaCentavos, p.custoPlanejadoCentavos, taxaPercent, impostoPercent),
      margemRealizadaPercent: margemReal(p.receitaCentavos, p.custoRealizadoCentavos, taxaPercent, impostoPercent),
      usouCustoCadastro: p.usouCustoCadastro,
      causas: [...p.causas],
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
}

export function somarCustosRealizados(ordens: readonly { custoRealizadoCentavos: number }[]): number {
  return ordens.reduce((s, o) => s + o.custoRealizadoCentavos, 0)
}

export function custosFechamComTolerancia(somaOrdens: number, cmvRealCentavos: number, tolerancia = 1): boolean {
  return Math.abs(somaOrdens - cmvRealCentavos) <= tolerancia
}

/**
 * Valoração pelo mesmo c_i do CMV (RF-908): garante que a soma das ordens
 * (+ movimentos sem ordem) fecha com o CMV real (±1¢).
 */
export function somarConsumoPorCustoUnitario(
  movimentacoes: readonly MovimentacaoParaCustoRealizado[],
  custosUnitarios: ReadonlyMap<string, EntradaDecimal>,
  somenteComOrdem = false,
): number {
  let total = zero()
  for (const mov of movimentacoes) {
    if (somenteComOrdem && !mov.ordemProducaoId) continue
    if (!TIPOS_CUSTO.has(mov.tipo)) continue
    const q = quantidadeConsumida(mov.saldoAnterior, mov.saldoAtual)
    if (q.isZero()) continue
    const c = paraDecimal(custosUnitarios.get(mov.insumoId) ?? 0, "c_i")
    total = total.plus(q.mul(c))
  }
  return arredondarCentavos(total)
}

export const ROTULO_CAUSA: Record<CausaDesvioMargem, string> = {
  perda: "Perda",
  preco_compra: "Preço de compra",
  rendimento: "Rendimento",
  sem_compra: "Sem compra (custo de cadastro)",
}
