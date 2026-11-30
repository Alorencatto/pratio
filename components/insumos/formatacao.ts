import type { UnidadeBase } from "@/lib/domain/conversao-unidades"
import { custoDeExibicao } from "@/lib/domain/insumo"

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Centavos inteiros para "R$ 12,00". */
export const formatarReais = (centavos: number): string => reais.format(centavos / 100)

/** Quantidade com até 3 casas, em pt-BR. */
export const formatarQuantidade = (valor: number): string => numero.format(valor)

export const ROTULO_UNIDADE_BASE: Record<UnidadeBase, string> = { G: "g", ML: "ml", UN: "un" }

/** "R$ 12,00 por kg": o custo guardado é por g (ou ml, un), e aqui é mostrado por kg, L ou un. */
export function textoDoCusto(custoPorUnidadeBaseCentavos: number, unidadeBase: UnidadeBase): string {
  const { valor, rotulo } = custoDeExibicao(custoPorUnidadeBaseCentavos, unidadeBase)
  return `${reais.format(valor)} por ${rotulo}`
}
