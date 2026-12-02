import DecimalJs from "decimal.js"
import { paraDecimal, zero, type Decimal } from "./decimal"

type Unidade = "G" | "ML" | "UN"

export interface ConsumoPorProduto {
  produzida: number
  insumos: { insumoId: string; quantidade: string; unidade: Unidade }[]
}

/** RF-803. Agrega antes de arredondar para manter a precisão da ficha em lotes. */
export function calcularBaixasDaProducao(produtos: readonly ConsumoPorProduto[]) {
  const totais = new Map<string, { quantidade: Decimal; unidade: Unidade }>()
  for (const { insumos, produzida } of produtos) {
    for (const { insumoId, quantidade, unidade } of insumos) {
      const consumo = paraDecimal(quantidade, "Consumo de insumo").mul(produzida)
      totais.set(insumoId, { unidade, quantidade: (totais.get(insumoId)?.quantidade ?? zero()).plus(consumo) })
    }
  }

  return [...totais].map(([insumoId, { quantidade, unidade }]) => ({
    insumoId, unidade,
    baixa: quantidade.toDecimalPlaces(unidade === "UN" ? 0 : 3, unidade === "UN" ? DecimalJs.ROUND_UP : DecimalJs.ROUND_HALF_UP),
  })).filter(({ baixa }) => !baixa.isZero())
}
