import Decimal from "decimal.js"

export function variacaoDePreco(antes: string, depois: string) {
  const anterior = new Decimal(antes)
  if (anterior.lte(0)) return null
  const percentual = new Decimal(depois).minus(anterior).div(anterior).times(100)
  return { percentual: percentual.toNumber(), alerta: percentual.gt(10) }
}
