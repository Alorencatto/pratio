import { expect, it } from "vitest"
import { converterMedidaCaseira, ratearCustoIndireto } from "./insumos-avancados"

it("D12 converte a medida pela equivalência específica do insumo", () => {
  expect(converterMedidaCaseira(1.5, 120.5)).toBe(180.75)
  expect(converterMedidaCaseira(0.5, 1.001)).toBe(0.501)
})

it("RF-207 rateia a despesa em centavos sem arredondar por unidade", () => {
  expect(ratearCustoIndireto(100, 3)).toBeCloseTo(33.333333)
  expect(ratearCustoIndireto(0, 100)).toBe(0)
})
