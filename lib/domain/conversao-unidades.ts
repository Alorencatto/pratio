/** Unidades que o produtor pode digitar na embalagem (seção 10.1). */
export const UNIDADES_DE_ENTRADA = ["G", "KG", "ML", "L", "UN"] as const
export type UnidadeDeEntrada = (typeof UNIDADES_DE_ENTRADA)[number]

/** Unidade base do insumo: sempre g, ml ou un. Massa e volume não se convertem entre si. */
export type UnidadeBase = "G" | "ML" | "UN"

const BASE_DE: Record<UnidadeDeEntrada, UnidadeBase> = { G: "G", KG: "G", ML: "ML", L: "ML", UN: "UN" }
const FATOR_PARA_BASE: Record<UnidadeDeEntrada, number> = { G: 1, KG: 1000, ML: 1, L: 1000, UN: 1 }

export function unidadeBaseDe(unidade: UnidadeDeEntrada): UnidadeBase {
  return BASE_DE[unidade]
}

/** Multiplicador inteiro da unidade de entrada para a unidade base (KG e L = 1000; demais = 1). */
export function fatorParaBase(unidade: UnidadeDeEntrada): number {
  return FATOR_PARA_BASE[unidade]
}

/**
 * Converte a quantidade da embalagem para a unidade base (KG × 1000, L × 1000), com 3 casas decimais
 * como no banco (`embalagemQtde Decimal(12,3)`).
 */
export function paraUnidadeBase(quantidade: number, unidade: UnidadeDeEntrada): number {
  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    throw new Error("A quantidade da embalagem precisa ser maior que zero.")
  }
  return Math.round(quantidade * FATOR_PARA_BASE[unidade] * 1000) / 1000
}
