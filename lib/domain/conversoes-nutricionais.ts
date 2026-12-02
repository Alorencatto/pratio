import { paraDecimal, type Decimal, type EntradaDecimal } from "./decimal"

export type UnidadeNutricional = "KCAL" | "G" | "MG" | "UG"

const FATORES_MASSA: Record<Exclude<UnidadeNutricional, "KCAL">, Decimal> = {
  G: paraDecimal("1", "Fator de massa"),
  MG: paraDecimal("1000", "Fator de massa"),
  UG: paraDecimal("1000000", "Fator de massa"),
}

export function converterValorNutricional(valor: EntradaDecimal, de: UnidadeNutricional, para: UnidadeNutricional): Decimal {
  if (de === para) return paraDecimal(valor, "O valor nutricional")
  if (de === "KCAL" || para === "KCAL") throw new Error("As unidades nutricionais são incompatíveis.")
  return paraDecimal(valor, "O valor nutricional").mul(FATORES_MASSA[para]).div(FATORES_MASSA[de])
}
