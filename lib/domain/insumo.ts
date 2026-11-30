/**
 * Custo do insumo (seção 10.2): preço da embalagem ÷ quantidade da embalagem na unidade base.
 * Resultado em centavos por unidade base, com 6 casas (como `custoPorUnidadeBaseCentavos Decimal(14,6)`).
 */
export function custoPorUnidadeBase(precoCentavos: number, quantidadeBase: number): number {
  if (!Number.isInteger(precoCentavos) || precoCentavos < 0) {
    throw new Error("O preço da embalagem precisa ser um valor inteiro em centavos, não negativo.")
  }
  if (!Number.isFinite(quantidadeBase) || quantidadeBase <= 0) {
    throw new Error("A quantidade da embalagem precisa ser maior que zero.")
  }
  return Math.round((precoCentavos / quantidadeBase) * 1_000_000) / 1_000_000
}

/** Custo por unidade de exibição: por kg (g), por L (ml) ou por unidade (un). Valor em reais. */
export function custoDeExibicao(custoPorUnidadeBaseCentavos: number, unidadeBase: "G" | "ML" | "UN"): { valor: number; rotulo: string } {
  if (unidadeBase === "G") return { valor: (custoPorUnidadeBaseCentavos * 1000) / 100, rotulo: "kg" }
  if (unidadeBase === "ML") return { valor: (custoPorUnidadeBaseCentavos * 1000) / 100, rotulo: "L" }
  return { valor: custoPorUnidadeBaseCentavos / 100, rotulo: "un" }
}
