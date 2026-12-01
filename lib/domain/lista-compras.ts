import { paraDecimal, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"

/**
 * Compra por embalagens inteiras (seção 10.11, passos 5 e 6; ADR 0014).
 * Na S6 o saldo de estoque descontado é zero: abatimento de estoque fica para a F2.
 */

export interface EmbalagemDeCompra {
  /** Quantidade da embalagem na unidade base do insumo (`embalagemQtde`). */
  quantidade: EntradaDecimal
  precoCentavos: number
}

export interface CompraDoInsumo {
  /** Embalagens inteiras a comprar (arredondadas para cima). */
  embalagens: number
  /** Quantidade total comprada na unidade base (`embalagens × quantidade da embalagem`). */
  quantidadeComprada: Decimal
  /** `embalagens × preço da embalagem`, em centavos inteiros. */
  custoEstimadoCentavos: number
}

export function calcularCompraDoInsumo(necessidade: EntradaDecimal, embalagem: EmbalagemDeCompra): CompraDoInsumo {
  const necessaria = paraDecimal(necessidade, "A necessidade do insumo")
  const tamanho = paraDecimal(embalagem.quantidade, "A quantidade da embalagem")
  if (necessaria.lt(0)) throw new Error("A necessidade do insumo não pode ser negativa.")
  if (tamanho.lte(0)) throw new Error("A quantidade da embalagem precisa ser maior que zero.")
  if (!Number.isInteger(embalagem.precoCentavos) || embalagem.precoCentavos < 0) {
    throw new Error("O preço da embalagem precisa ser um valor inteiro em centavos, não negativo.")
  }
  const embalagens = necessaria.div(tamanho).ceil().toNumber()
  return {
    embalagens,
    quantidadeComprada: tamanho.mul(embalagens),
    custoEstimadoCentavos: embalagens * embalagem.precoCentavos,
  }
}
