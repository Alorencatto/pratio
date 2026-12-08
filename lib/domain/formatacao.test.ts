import { describe, expect, it } from "vitest"

import {
  formatarDataBr,
  formatarKcal,
  formatarMoeda,
  formatarNumero,
  formatarNutriente,
  formatarPercentualPtBr,
  formatarPeso,
} from "./formatacao"

describe("formatacao pt-BR", () => {
  it("formata moeda em reais a partir de centavos", () => {
    expect(formatarMoeda(389).replace(/\u00a0/g, " ")).toBe("R$ 3,89")
    expect(formatarMoeda(123456).replace(/\u00a0/g, " ")).toBe("R$ 1.234,56")
    expect(formatarMoeda(-379).replace(/\u00a0/g, " ")).toBe("-R$ 3,79")
  })

  it("formata kcal sem zeros à direita desnecessários", () => {
    expect(formatarKcal("380.000")).toBe("380 kcal")
    expect(formatarKcal(380.5)).toBe("380,5 kcal")
    expect(formatarKcal(1250)).toBe("1.250 kcal")
  })

  it("formata peso com separador de milhar e vírgula decimal", () => {
    expect(formatarPeso("98.090", "G")).toBe("98,09 g")
    expect(formatarPeso("0.120", "G")).toBe("0,12 g")
    expect(formatarPeso("0.000", "G")).toBe("0 g")
    expect(formatarPeso(1470.588, "G")).toBe("1.470,59 g")
    expect(formatarPeso(2550, "G")).toBe("2.550 g")
    expect(formatarPeso(1000, "G")).toBe("1.000 g")
    expect(formatarPeso(1.5, "KG")).toBe("1,5 kg")
    expect(formatarPeso(500, "ML")).toBe("500 ml")
  })

  it("formata nutrientes conforme a unidade", () => {
    expect(formatarNutriente("380.000", "KCAL")).toBe("380 kcal")
    expect(formatarNutriente("98.090", "G")).toBe("98,09 g")
    expect(formatarNutriente("12.500", "MG")).toBe("12,5 mg")
    expect(formatarNutriente("5.000", "UG")).toBe("5 µg")
    expect(formatarNutriente(null, "G")).toBe("—")
  })

  it("formata percentuais em pt-BR", () => {
    expect(formatarPercentualPtBr(96.49)).toBe("96,49%")
    expect(formatarPercentualPtBr(40, 1)).toBe("40,0%")
    expect(formatarPercentualPtBr(80)).toBe("80%")
  })

  it("formata números genéricos e datas em dd/mm/aaaa", () => {
    expect(formatarNumero(1470.588, { max: 3 })).toBe("1.470,588")
    expect(formatarDataBr("2026-12-16")).toBe("16/12/2026")
    expect(formatarDataBr("2026-12-17T00:00:00.000Z")).toBe("17/12/2026")
  })
})
