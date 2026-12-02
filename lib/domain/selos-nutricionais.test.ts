import { describe, expect, it } from "vitest"

import { selosComerciais } from "./selos-nutricionais"

const base = {
  estadoCalculo: "COMPLETO" as const,
  proteinaPorPorcao: 12,
  estadoProteina: "CONHECIDO" as const,
  estadoAlergenico: "REVISADO" as const,
  alergenicos: [
    { chave: "LEITE", estado: "NAO_CONTEM" as const },
    { chave: "LACTOSE", estado: "NAO_CONTEM" as const },
  ],
}

describe("selos comerciais", () => {
  it("marca alto em proteína a partir de 10 g e sem lactose só com revisão concluída", () => {
    expect(selosComerciais(base)).toEqual(["ALTO_EM_PROTEINA", "SEM_LACTOSE"])
  })

  it("não gera selo com cálculo incompleto, proteína baixa ou alergênico incerto", () => {
    expect(selosComerciais({ ...base, estadoCalculo: "INCOMPLETO" })).toEqual([])
    expect(selosComerciais({ ...base, proteinaPorPorcao: 9.9 })).toEqual(["SEM_LACTOSE"])
    expect(selosComerciais({ ...base, estadoAlergenico: "PENDENTE" })).toEqual(["ALTO_EM_PROTEINA"])
    expect(selosComerciais({ ...base, alergenicos: [{ chave: "LACTOSE", estado: "PODE_CONTER" }, { chave: "LEITE", estado: "NAO_CONTEM" }] })).toEqual(["ALTO_EM_PROTEINA"])
    expect(selosComerciais({ ...base, alergenicos: [{ chave: "LEITE", estado: "NAO_CONTEM" }] })).toEqual(["ALTO_EM_PROTEINA"])
  })
})
