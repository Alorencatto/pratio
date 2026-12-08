import { ErroDeNegocio } from "@/lib/http/erros"
import { formatarNumero } from "./formatacao"

export type ModoArredondamentoPreco = "NENHUM" | "PROXIMO_0_50" | "PROXIMO_1_00" | "TERMINA_90"

export const MARGEM_ALVO_MAXIMA = 80
export const FATOR_PRECO_SUGERIDO_ALTO = 10

const pctBr = (valor: number) => formatarNumero(valor, { min: 0, max: 2 })

/** Teto exclusivo da margem alvo: margem + taxa + imposto deve ser < 100. */
export function margemMaximaExclusiva(taxaPagamento: number, imposto: number): number {
  return Math.max(0, Math.round((100 - taxaPagamento - imposto) * 100) / 100)
}

/** Teto efetivo da margem alvo: limitado a 80% e à folga abaixo de 100% com taxas e impostos. */
export function margemAlvoMaximaPermitida(taxaPagamento: number, imposto: number): number {
  const folga = Math.max(0, Math.round((100 - taxaPagamento - imposto - 0.01) * 100) / 100)
  return Math.min(MARGEM_ALVO_MAXIMA, folga)
}

/** Valida a margem alvo sem trocar o valor em silêncio; retorna mensagem de erro ou null. */
export function validarMargemAlvo(margemAlvo: number, taxaPagamento: number, imposto: number): string | null {
  if (!Number.isFinite(margemAlvo) || margemAlvo < 0) return "A margem alvo não pode ser negativa."
  if (margemAlvo >= 100) return "A margem precisa ser menor que 100%."
  if (margemAlvo + taxaPagamento + imposto >= 100) {
    return mensagemMargemIncompativel(margemAlvo, taxaPagamento, imposto)
  }
  if (margemAlvo > MARGEM_ALVO_MAXIMA) {
    return `A margem alvo pode ser de no máximo ${MARGEM_ALVO_MAXIMA}%.`
  }
  return null
}

/** Indica quando o preço sugerido excede 10x o custo total (exige aviso e confirmação). */
export function precoSugeridoEhAlto(precoSugeridoCentavos: number, custoTotalCentavos: number): boolean {
  return custoTotalCentavos > 0 && precoSugeridoCentavos > custoTotalCentavos * FATOR_PRECO_SUGERIDO_ALTO
}

export function mensagemMargemIncompativel(margemAlvo: number, taxaPagamento: number, imposto: number): string {
  const teto = margemMaximaExclusiva(taxaPagamento, imposto)
  return `Margem + taxa (${pctBr(taxaPagamento)}%) + imposto (${pctBr(imposto)}%) precisa ser menor que 100%. Com esses valores, a margem máxima é ${pctBr(teto)}%.`
}

export function somaPercentuais(margemAlvo: number, taxaPagamento: number, imposto: number): number {
  const soma = margemAlvo + taxaPagamento + imposto
  if (soma >= 100) {
    throw new ErroDeNegocio(422, "MARGEM_INCOMPATIVEL", mensagemMargemIncompativel(margemAlvo, taxaPagamento, imposto))
  }
  return soma
}

export function arredondarPreco(valorCentavos: number, modo: ModoArredondamentoPreco): number {
  if (modo === "NENHUM") return Math.round(valorCentavos)
  if (modo === "PROXIMO_0_50") return Math.ceil(valorCentavos / 50) * 50
  if (modo === "PROXIMO_1_00") return Math.ceil(valorCentavos / 100) * 100
  const reais = Math.floor(valorCentavos / 100)
  return (reais + (valorCentavos <= reais * 100 + 90 ? 0 : 1)) * 100 + 90
}

export function precoSugerido(
  custoTotalCentavos: number,
  margemAlvo: number,
  taxa: number,
  imposto: number,
  arredondamento: ModoArredondamentoPreco,
): number {
  const total = somaPercentuais(margemAlvo, taxa, imposto)
  return arredondarPreco(custoTotalCentavos / (1 - total / 100), arredondamento)
}

/** Como `precoSugerido`, mas devolve `null` quando a margem é incompatível (cascata / recálculo em lote). */
export function precoSugeridoOuNulo(
  custoTotalCentavos: number,
  margemAlvo: number,
  taxa: number,
  imposto: number,
  arredondamento: ModoArredondamentoPreco,
): number | null {
  try {
    return precoSugerido(custoTotalCentavos, margemAlvo, taxa, imposto, arredondamento)
  } catch (erro) {
    if (erro instanceof ErroDeNegocio && erro.code === "MARGEM_INCOMPATIVEL") return null
    throw erro
  }
}

export function lucroUnitario(preco: number, custoTotal: number, taxa: number, imposto: number): number {
  return preco * (1 - (taxa + imposto) / 100) - custoTotal
}

export function margemReal(preco: number, custoTotal: number, taxa: number, imposto: number): number {
  return preco === 0 ? 0 : (lucroUnitario(preco, custoTotal, taxa, imposto) / preco) * 100
}

export function alertaDeMargem(real: number, alvo: number): "OK" | "ATENCAO" | "NEGATIVA" {
  return real < 0 ? "NEGATIVA" : real < alvo * 0.5 ? "ATENCAO" : "OK"
}
