import Decimal from "decimal.js"
import { margemReal } from "@/lib/domain/preco"

export function avaliarAltaDeCusto(antes: string, depois: string, limitePercent: number, unidadesCompativeis = true): boolean {
  const anterior = new Decimal(antes)
  return unidadesCompativeis && anterior.gt(0) && new Decimal(depois).minus(anterior).div(anterior).times(100).gt(limitePercent)
}

export function compararMargemDoProduto(precoCentavos: number, custoAntesCentavos: number, custoDepoisCentavos: number, taxaPercent: number, impostoPercent: number) {
  const lucroAntesCentavos = precoCentavos - (precoCentavos * (taxaPercent + impostoPercent) / 100) - custoAntesCentavos
  const lucroDepoisCentavos = precoCentavos - (precoCentavos * (taxaPercent + impostoPercent) / 100) - custoDepoisCentavos
  const margemAntesPercent = margemReal(precoCentavos, custoAntesCentavos, taxaPercent, impostoPercent)
  const margemDepoisPercent = margemReal(precoCentavos, custoDepoisCentavos, taxaPercent, impostoPercent)
  return { lucroAntesCentavos, lucroDepoisCentavos, diferencaLucroCentavos: lucroDepoisCentavos - lucroAntesCentavos, margemAntesPercent, margemDepoisPercent, diferencaMargemPontosPercentuais: margemDepoisPercent - margemAntesPercent }
}
