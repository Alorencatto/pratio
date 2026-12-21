import { custoPorUnidadeBase } from "@/lib/domain/insumo"
import {
  extrairTamanhoDoPacote,
  tamanhoFisicoDe,
  type TamanhoPacoteMercado,
} from "@/lib/domain/tamanho-pacote-mercado"
import type { UnidadeBase } from "@/lib/domain/conversao-unidades"

export type OfertaNormalizada = {
  comparavel: boolean
  quantidadeBase: number | null
  unidadeBase: UnidadeBase | null
  tamanhoTexto: string | null
  precoPorUnidadeBaseCentavos: number | null
}

export type OpcoesNormalizacaoMercado = {
  /** Tamanho lido na página pública/URL, usado quando o nome não tem tamanho físico. */
  tamanhoPagina?: string | null
}

/** Converte reais (ex.: 5.99) para centavos inteiros. */
export function reaisParaCentavos(reais: number): number {
  if (!Number.isFinite(reais) || reais < 0) {
    throw new Error("O preço precisa ser um número não negativo.")
  }
  return Math.round(reais * 100)
}

export function escolherTamanhoDoProduto(
  nomeOuTamanho: string,
  tamanhoPagina?: string | null,
): TamanhoPacoteMercado | null {
  const doNome = extrairTamanhoDoPacote(nomeOuTamanho)
  if (tamanhoFisicoDe(doNome)) return doNome

  const daPagina = tamanhoPagina ? extrairTamanhoDoPacote(tamanhoPagina) : null
  if (tamanhoFisicoDe(daPagina)) return daPagina
  return doNome ?? daPagina
}

/**
 * Normaliza o preço do pacote para a unidade base do insumo.
 * Sem tamanho identificável, ou com unidade incompatível, a oferta fica "não comparável".
 */
export function normalizarOfertaDeMercado(
  precoCentavos: number,
  nomeOuTamanho: string,
  unidadeInsumo?: UnidadeBase,
  opcoes: OpcoesNormalizacaoMercado = {},
): OfertaNormalizada {
  const tamanho = escolherTamanhoDoProduto(nomeOuTamanho, opcoes.tamanhoPagina)
  if (!tamanho) {
    return {
      comparavel: false,
      quantidadeBase: null,
      unidadeBase: null,
      tamanhoTexto: null,
      precoPorUnidadeBaseCentavos: null,
    }
  }
  if (unidadeInsumo && tamanho.unidadeBase !== unidadeInsumo) {
    return {
      comparavel: false,
      quantidadeBase: tamanho.quantidadeBase,
      unidadeBase: tamanho.unidadeBase,
      tamanhoTexto: tamanho.texto,
      precoPorUnidadeBaseCentavos: null,
    }
  }
  return {
    comparavel: true,
    quantidadeBase: tamanho.quantidadeBase,
    unidadeBase: tamanho.unidadeBase,
    tamanhoTexto: tamanho.texto,
    precoPorUnidadeBaseCentavos: custoPorUnidadeBase(precoCentavos, tamanho.quantidadeBase),
  }
}

export function diferencaPercentual(precoMercado: number, precoCadastrado: number): number | null {
  if (!Number.isFinite(precoMercado) || !Number.isFinite(precoCadastrado) || precoCadastrado === 0) return null
  return Math.round(((precoMercado - precoCadastrado) / precoCadastrado) * 1000) / 10
}

export function menorPrecoComparavel(precos: readonly (number | null | undefined)[]): number | null {
  const validos = precos.filter((p): p is number => typeof p === "number" && Number.isFinite(p))
  if (!validos.length) return null
  return Math.min(...validos)
}
