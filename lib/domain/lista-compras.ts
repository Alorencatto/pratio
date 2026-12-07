import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"

/**
 * Compra por embalagens inteiras (seção 10.11, passos 5 e 6; ADR 0014).
 */

export interface EmbalagemDeCompra {
  /** Quantidade da embalagem na unidade base do insumo (`embalagemQtde`). */
  quantidade: EntradaDecimal
  precoCentavos: number
}

export type MotivoDaCompra = "producao" | "reposicao_minimo" | "producao_e_reposicao"

export function rotuloDoMotivo(motivo: MotivoDaCompra | null): string {
  if (motivo === "reposicao_minimo") return "Reposição do mínimo"
  if (motivo === "producao_e_reposicao") return "Produção + reposição do mínimo"
  return "Produção do período"
}

export interface CompraDoInsumo {
  motivo: MotivoDaCompra | null
  custoProducaoCentavos: number
  custoReposicaoCentavos: number
  quantidadeAComprar: Decimal
  /** Embalagens inteiras a comprar (arredondadas para cima). */
  embalagens: number
  /** Quantidade total comprada na unidade base (`embalagens × quantidade da embalagem`). */
  quantidadeComprada: Decimal
  /** `embalagens × preço da embalagem`, em centavos inteiros. */
  custoEstimadoCentavos: number
}

export function calcularCompraDoInsumo(necessidade: EntradaDecimal, embalagem: EmbalagemDeCompra, saldo: EntradaDecimal = 0, minimo: EntradaDecimal = 0): CompraDoInsumo {
  const necessaria = paraDecimal(necessidade, "A necessidade do insumo")
  const tamanho = paraDecimal(embalagem.quantidade, "A quantidade da embalagem")
  if (necessaria.lt(0)) throw new Error("A necessidade do insumo não pode ser negativa.")
  if (tamanho.lte(0)) throw new Error("A quantidade da embalagem precisa ser maior que zero.")
  if (!Number.isInteger(embalagem.precoCentavos) || embalagem.precoCentavos < 0) {
    throw new Error("O preço da embalagem precisa ser um valor inteiro em centavos, não negativo.")
  }
  const disponivel = paraDecimal(saldo, "O saldo do insumo")
  if (disponivel.lt(0)) throw new Error("O saldo do insumo não pode ser negativo.")
  const estoqueMinimo = paraDecimal(minimo, "O estoque mínimo do insumo")
  if (estoqueMinimo.lt(0)) throw new Error("O estoque mínimo do insumo não pode ser negativo.")
  const falta = necessaria.plus(estoqueMinimo).minus(disponivel)
  const quantidadeAComprar = falta.lt(0) ? zero() : falta
  const embalagens = quantidadeAComprar.div(tamanho).ceil().toNumber()
  const faltaProducao = necessaria.minus(disponivel)
  const quantidadeProducao = faltaProducao.gt(0) ? faltaProducao : zero()
  const quantidadeReposicao = quantidadeAComprar.minus(quantidadeProducao)
  const embalagensProducao = quantidadeProducao.div(tamanho).ceil().toNumber()
  const motivo: MotivoDaCompra | null = quantidadeAComprar.isZero() ? null
    : quantidadeProducao.gt(0) && quantidadeReposicao.gt(0) ? "producao_e_reposicao"
    : quantidadeProducao.gt(0) ? "producao" : "reposicao_minimo"
  return {
    motivo,
    custoProducaoCentavos: embalagensProducao * embalagem.precoCentavos,
    custoReposicaoCentavos: (embalagens - embalagensProducao) * embalagem.precoCentavos,
    quantidadeAComprar,
    embalagens,
    quantidadeComprada: tamanho.mul(embalagens),
    custoEstimadoCentavos: embalagens * embalagem.precoCentavos,
  }
}
