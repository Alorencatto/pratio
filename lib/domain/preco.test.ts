import { describe, expect, it } from "vitest"

import { ErroDeNegocio } from "@/lib/http/erros"
import {
  alertaDeMargem,
  arredondarPreco,
  lucroUnitario,
  margemAlvoMaximaPermitida,
  margemMaximaExclusiva,
  margemReal,
  precoSugerido,
  precoSugeridoEhAlto,
  precoSugeridoOuNulo,
  somaPercentuais,
  validarMargemAlvo,
} from "@/lib/domain/preco"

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

  it("rejeita percentuais ≥ 100% com ErroDeNegocio e mensagem do teto", () => {
    expect(margemMaximaExclusiva(3.5, 0)).toBe(96.5)
    expect(() => somaPercentuais(96.5, 3.5, 0)).toThrow(ErroDeNegocio)
    try {
      somaPercentuais(99.99, 3.5, 0)
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroDeNegocio)
      expect((erro as ErroDeNegocio).code).toBe("MARGEM_INCOMPATIVEL")
      expect((erro as ErroDeNegocio).status).toBe(422)
      expect((erro as ErroDeNegocio).message).toContain("96,5")
      expect((erro as ErroDeNegocio).message).toContain("3,5")
    }
    expect(precoSugeridoOuNulo(100, 99.99, 3.5, 0, "NENHUM")).toBeNull()
    expect(precoSugeridoOuNulo(100, 40, 3.5, 0, "NENHUM")).toBeTypeOf("number")
    expect(margemReal(0, 100, 2, 3)).toBe(0)
  })

  it("valida margem alvo com teto de 80% e erro claro para >= 100%", () => {
    expect(margemAlvoMaximaPermitida(3.5, 0)).toBe(80)
    expect(margemAlvoMaximaPermitida(25, 0)).toBe(74.99)
    expect(validarMargemAlvo(-5, 3.5, 0)).toBe("A margem alvo não pode ser negativa.")
    expect(validarMargemAlvo(100, 3.5, 0)).toBe("A margem precisa ser menor que 100%.")
    expect(validarMargemAlvo(150, 3.5, 0)).toBe("A margem precisa ser menor que 100%.")
    expect(validarMargemAlvo(85, 3.5, 0)).toBe("A margem alvo pode ser de no máximo 80%.")
    expect(validarMargemAlvo(80, 3.5, 0)).toBeNull()
  })

  it("sinaliza preço sugerido acima de 10x o custo", () => {
    expect(precoSugeridoEhAlto(3890000, 389)).toBe(true)
    expect(precoSugeridoEhAlto(3891, 389)).toBe(true)
    expect(precoSugeridoEhAlto(3890, 389)).toBe(false)
    expect(precoSugeridoEhAlto(1000, 0)).toBe(false)
  })
})
