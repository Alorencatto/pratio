import { describe, expect, it } from "vitest"

import { diferencaPercentual, menorPrecoComparavel, normalizarOfertaDeMercado, reaisParaCentavos } from "./preco-mercado"

describe("normalizarOfertaDeMercado", () => {
  it("compara pacotes de 1 kg e 5 kg pelo preço por kg", () => {
    const umKg = normalizarOfertaDeMercado(reaisParaCentavos(8.9), "Farinha 1kg", "G")
    const cincoKg = normalizarOfertaDeMercado(reaisParaCentavos(39.5), "Farinha 5kg", "G")
    expect(umKg.comparavel).toBe(true)
    expect(cincoKg.comparavel).toBe(true)
    expect(umKg.precoPorUnidadeBaseCentavos).toBeCloseTo(0.89, 6)
    expect(cincoKg.precoPorUnidadeBaseCentavos).toBeCloseTo(0.79, 6)
    expect(cincoKg.precoPorUnidadeBaseCentavos!).toBeLessThan(umKg.precoPorUnidadeBaseCentavos!)
  })

  it("marca oferta sem tamanho como não comparável", () => {
    const oferta = normalizarOfertaDeMercado(199, "Alface crespa", "G")
    expect(oferta.comparavel).toBe(false)
    expect(oferta.precoPorUnidadeBaseCentavos).toBeNull()
  })

  it("não cruza massa com volume", () => {
    const oferta = normalizarOfertaDeMercado(500, "Leite 1L", "G")
    expect(oferta.comparavel).toBe(false)
  })
})

describe("comparativo", () => {
  it("calcula diferença percentual e o menor preço", () => {
    expect(diferencaPercentual(80, 100)).toBe(-20)
    expect(menorPrecoComparavel([1.2, null, 0.9, 1.5])).toBe(0.9)
  })
})
