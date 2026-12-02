import Decimal from "decimal.js"

export function ratearCustoIndireto(totalCentavos: number, volume: number) {
  return new Decimal(totalCentavos).div(Math.max(1, volume)).toNumber()
}

export function converterMedidaCaseira(quantidade: number, fator: number) {
  return new Decimal(quantidade).times(fator).toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toNumber()
}
