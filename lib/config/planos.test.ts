import { describe, expect, it } from "vitest"

import { PLANOS_SAAS } from "@/lib/config/planos"

describe("PLANOS_SAAS (seção 13)", () => {
  it("define os três planos com códigos únicos", () => {
    const codigos = PLANOS_SAAS.map((plano) => plano.codigo)
    expect(codigos).toEqual(["gratis", "essencial", "pro"])
    expect(new Set(codigos).size).toBe(codigos.length)
  })

  it("o plano grátis é gratuito e sem módulos extras", () => {
    const gratis = PLANOS_SAAS.find((plano) => plano.codigo === "gratis")
    expect(gratis?.precoMensalCentavos).toBe(0)
    expect(gratis?.modulosIncluidos).toEqual([])
  })

  it("preços são inteiros em centavos", () => {
    for (const plano of PLANOS_SAAS) {
      expect(Number.isInteger(plano.precoMensalCentavos)).toBe(true)
    }
  })

  it("define créditos mensais do assistente (#180)", () => {
    expect(PLANOS_SAAS.map((plano) => [plano.codigo, plano.limiteCreditosAssistenteMes])).toEqual([
      ["gratis", 50],
      ["essencial", 300],
      ["pro", 1500],
    ])
  })
})
