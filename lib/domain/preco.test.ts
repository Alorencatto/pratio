import { describe, expect, it } from "vitest"
import { alertaDeMargem, arredondarPreco, lucroUnitario, margemReal, precoSugerido, somaPercentuais } from "@/lib/domain/preco"

describe("preço RF-205", () => {
  it("calcula sugestão, arredondamentos, margem e lucro", () => {
    expect(precoSugerido(428.5, 40, 3.5, 0, "NENHUM")).toBe(758)
    expect(arredondarPreco(758, "PROXIMO_0_50")).toBe(800)
    expect(arredondarPreco(758, "PROXIMO_1_00")).toBe(800)
    expect(arredondarPreco(758, "TERMINA_90")).toBe(790)
    expect(margemReal(758, 428.5, 3.5, 0)).toBeCloseTo(39.97, 2)
    expect(lucroUnitario(758, 428.5, 3.5, 0)).toBeCloseTo(302.97, 2)
    expect(alertaDeMargem(-1, 40)).toBe("NEGATIVA")
    expect(alertaDeMargem(10, 40)).toBe("ATENCAO")
    expect(alertaDeMargem(20, 40)).toBe("OK")
  })
  it("rejeita percentuais que chegam a 100% e lida com preço zero", () => {
    expect(() => somaPercentuais(90, 10, 0)).toThrow("A soma de margem, taxa e imposto precisa ser menor que 100%.")
    expect(margemReal(0, 100, 2, 3)).toBe(0)
  })
})
