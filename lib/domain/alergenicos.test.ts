import { describe, expect, it } from "vitest"

import {
  assinaturaDaComposicaoDoProduto,
  derivarAlergenicos,
  ordenarIngredientesPorQuantidade,
  type ComponenteAlergenico,
  type RegistroAlergenico,
} from "./alergenicos"

const componente = (
  id: string,
  nome: string,
  alergenicos: readonly RegistroAlergenico[],
  filhos: ComponenteAlergenico[] = [],
  quantidade?: number,
): ComponenteAlergenico => ({ id, nome, alergenicos, filhos, quantidade })

describe("derivação de ingredientes e alergênicos (RF-212)", () => {
  it("ordena pelo que tem mais, remove duplicatas e escolhe o estado mais forte", () => {
    const resultado = derivarAlergenicos({ componentes: [
      componente("a", "Farinha", [{ chave: "TRIGO", estado: "CONTEM", origem: "DECLARACAO" }], [], 100),
      componente("b", "Molho", [{ chave: "SOJA", estado: "PODE_CONTER", origem: "DECLARACAO" }], [
        componente("c", "Farinha", [{ chave: "TRIGO", estado: "PODE_CONTER", origem: "DECLARACAO" }], [], 50),
      ], 200),
    ] })
    expect(resultado.ingredientes).toEqual(["Molho", "Farinha"])
    expect(resultado.alergenicos).toEqual([
      expect.objectContaining({ chave: "SOJA", estado: "PODE_CONTER" }),
      expect.objectContaining({ chave: "TRIGO", estado: "CONTEM" }),
    ])
  })

  it("soma quantidades do mesmo nome e desempata por nome", () => {
    expect(ordenarIngredientesPorQuantidade([
      { nome: "Sal", quantidade: 10 },
      { nome: "Arroz", quantidade: 100 },
      { nome: "Feijão", quantidade: 100 },
    ])).toEqual(["Arroz", "Feijão", "Sal"])
  })

  it("detecta mudança real na composição do produto", () => {
    const base = [{ insumoId: "a", receitaId: null, quantidade: 100, unidade: "G" }]
    expect(assinaturaDaComposicaoDoProduto(base)).toBe(
      assinaturaDaComposicaoDoProduto([{ ...base[0]!, quantidade: "100.000" }]),
    )
    expect(assinaturaDaComposicaoDoProduto(base)).not.toBe(
      assinaturaDaComposicaoDoProduto([{ ...base[0]!, quantidade: 120 }]),
    )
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
