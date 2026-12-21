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

  it("compara multipack pelo total de unidades convertido à unidade base", () => {
    const pack = normalizarOfertaDeMercado(reaisParaCentavos(25.02), "Pack Refrigerante 350ml com 6 Unidades", "ML")
    expect(pack.comparavel).toBe(true)
    expect(pack.quantidadeBase).toBe(2100)
    expect(pack.tamanhoTexto).toContain("com 6 Unidades")
  })

  it("usa o tamanho da página pública quando o nome não informa massa ou volume", () => {
    const oferta = normalizarOfertaDeMercado(
      reaisParaCentavos(14.99),
      "Leite Fermentado Yakult 40 com 6 Unidades",
      "G",
      { tamanhoPagina: "80g com 6 Unidades" },
    )
    expect(oferta.comparavel).toBe(true)
    expect(oferta.quantidadeBase).toBe(480)
    expect(oferta.unidadeBase).toBe("G")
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
