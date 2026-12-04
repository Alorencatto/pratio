import { describe, expect, it } from "vitest"
import { avaliarAltaDeCusto, compararMargemDoProduto } from "./alerta-inflacao"

describe("alerta de inflação", () => {
  it("só dispara quando a alta excede o limite configurado", () => {
    expect(avaliarAltaDeCusto("100", "110", 10)).toBe(false)
    expect(avaliarAltaDeCusto("100", "110.01", 10)).toBe(true)
    expect(avaliarAltaDeCusto("100", "109.99", 10)).toBe(false)
  })

  it("não compara custo anterior zerado nem unidade incompatível", () => {
    expect(avaliarAltaDeCusto("0", "12", 10)).toBe(false)
    expect(avaliarAltaDeCusto("100", "150", 10, false)).toBe(false)
  })

  it("compara lucro e margem com o mesmo preço praticado", () => {
    expect(compararMargemDoProduto(1000, 400, 500, 0, 0)).toEqual({
      lucroAntesCentavos: 600,
      lucroDepoisCentavos: 500,
      diferencaLucroCentavos: -100,
      margemAntesPercent: 60,
      margemDepoisPercent: 50,
      diferencaMargemPontosPercentuais: -10,
    })
  })

  it("representa margem negativa após a alta", () => {
    expect(compararMargemDoProduto(1000, 900, 1100, 0, 0).margemDepoisPercent).toBe(-10)
  })
})
