import { describe, expect, it } from "vitest"

import { derivarAlergenicos, type ComponenteAlergenico, type RegistroAlergenico } from "./alergenicos"

const componente = (id: string, nome: string, alergenicos: readonly RegistroAlergenico[], filhos: ComponenteAlergenico[] = []): ComponenteAlergenico => ({ id, nome, alergenicos, filhos })

describe("derivação de ingredientes e alergênicos (RF-212)", () => {
  it("preserva ordem, remove duplicatas e escolhe o estado mais forte", () => {
    const resultado = derivarAlergenicos({ componentes: [
      componente("a", "Farinha", [{ chave: "TRIGO", estado: "CONTEM", origem: "DECLARACAO" }]),
      componente("b", "Molho", [{ chave: "SOJA", estado: "PODE_CONTER", origem: "DECLARACAO" }], [componente("c", "Farinha", [{ chave: "TRIGO", estado: "PODE_CONTER", origem: "DECLARACAO" }])]),
    ] })
    expect(resultado.ingredientes).toEqual(["Farinha", "Molho"])
    expect(resultado.alergenicos).toEqual([
      expect.objectContaining({ chave: "SOJA", estado: "PODE_CONTER" }),
      expect.objectContaining({ chave: "TRIGO", estado: "CONTEM" }),
    ])
  })

  it("propaga desconhecido quando um componente não tem registro", () => {
    const resultado = derivarAlergenicos({ componentes: [componente("a", "Ingrediente", [])] })
    expect(resultado.estado).toBe("PENDENTE")
    expect(resultado.alergenicos).toEqual([])
    expect(resultado.componentesSemRegistro).toEqual(["a"])
  })

  it("preserva desconhecido explícito sem convertê-lo em não contém", () => {
    const resultado = derivarAlergenicos({ componentes: [componente("a", "Ingrediente", [{ chave: "LEITE", estado: "DESCONHECIDO", origem: "DECLARACAO" }])] })
    expect(resultado.alergenicos).toEqual([expect.objectContaining({ chave: "LEITE", estado: "DESCONHECIDO" })])
  })

  it("mantém revisão manual do produto como fonte de precedência", () => {
    const manual = { estado: "REVISADO" as const, ingredientes: ["Farinha especial"], alergenicos: [{ chave: "TRIGO" as const, estado: "NAO_CONTEM" as const, origem: "MANUAL" as const }], componentesSemRegistro: [] }
    expect(derivarAlergenicos({ componentes: [componente("a", "Farinha", [{ chave: "TRIGO", estado: "CONTEM", origem: "DECLARACAO" }])], revisaoManual: manual })).toEqual(manual)
  })
})
