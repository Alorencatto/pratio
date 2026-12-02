import { describe, expect, it } from "vitest"

import { converterValorNutricional } from "./conversoes-nutricionais"

describe("conversões nutricionais (RF-1005)", () => {
  it("converte massa entre G, MG e UG com Decimal", () => {
    expect(converterValorNutricional("1", "MG", "UG").toString()).toBe("1000")
    expect(converterValorNutricional("1", "G", "MG").toString()).toBe("1000")
    expect(converterValorNutricional("1000000", "UG", "G").toString()).toBe("1")
  })

  it("rejeita conversão entre massa e energia", () => {
    expect(() => converterValorNutricional("1", "KCAL", "MG")).toThrow("incompatíveis")
  })
})
