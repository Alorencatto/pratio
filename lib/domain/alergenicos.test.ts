import { describe, expect, it } from "vitest"

import {
  assinaturaDaComposicaoComQuantidades,
  assinaturaDaComposicaoDoProduto,
  assinaturaDosItensDaReceita,
  derivarAlergenicos,
  ordenarIngredientesPorQuantidade,
  revisaoContinuaValida,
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

  it("ignora quantidade, unidade e ordem na assinatura de alergênicos (R1)", () => {
    const base = [{ insumoId: "a", receitaId: null, quantidade: 100, unidade: "G" }]
    expect(assinaturaDaComposicaoDoProduto(base)).toBe(
      assinaturaDaComposicaoDoProduto([{ ...base[0]!, quantidade: 120, unidade: "KG" }]),
    )
    expect(assinaturaDaComposicaoDoProduto(base)).not.toBe(
      assinaturaDaComposicaoDoProduto([{ insumoId: "b", receitaId: null, quantidade: 100, unidade: "G" }]),
    )
  })

  it("detecta mudança de proporção na assinatura nutricional", () => {
    const base = [{ insumoId: "a", receitaId: null, quantidade: 100, unidade: "G" }]
    expect(assinaturaDaComposicaoComQuantidades(base)).toBe(
      assinaturaDaComposicaoComQuantidades([{ ...base[0]!, quantidade: "100.000" }]),
    )
    expect(assinaturaDaComposicaoComQuantidades(base)).not.toBe(
      assinaturaDaComposicaoComQuantidades([{ ...base[0]!, quantidade: 120 }]),
    )
  })

  it("detecta troca de itens na receita (R5)", () => {
    const base = [{ insumoId: "a", subReceitaId: null }]
    expect(assinaturaDosItensDaReceita(base)).toBe(
      assinaturaDosItensDaReceita([{ insumoId: "a", subReceitaId: null }]),
    )
    expect(assinaturaDosItensDaReceita(base)).not.toBe(
      assinaturaDosItensDaReceita([{ insumoId: "b", subReceitaId: null }]),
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

describe("revisão de alergênicos continua válida (#159 R2/R5 / #161)", () => {
  const R = (chave: string, estado: string) => ({ chave: chave as RegistroAlergenico["chave"], estado: estado as RegistroAlergenico["estado"] })

  it("mantém quando o derivado está coberto e preserva 'Pode conter' manual", () => {
    const revisado = [R("LEITE", "CONTEM"), R("AMENDOIM", "PODE_CONTER"), R("TRIGO", "NAO_CONTEM")]
    const derivado = [R("LEITE", "CONTEM")]
    expect(revisaoContinuaValida(revisado, derivado, false)).toBe(true)
  })

  it("invalida quando aparece um alergênico novo no derivado", () => {
    expect(revisaoContinuaValida([R("TRIGO", "CONTEM")], [R("TRIGO", "CONTEM"), R("LEITE", "CONTEM")], false)).toBe(false)
  })

  it("invalida quando um 'Contém' revisado some do derivado", () => {
    expect(revisaoContinuaValida([R("TRIGO", "CONTEM"), R("LEITE", "CONTEM")], [R("TRIGO", "CONTEM")], false)).toBe(false)
  })

  it("invalida quando o derivado sobe para Contém um que estava Pode conter", () => {
    expect(revisaoContinuaValida([R("LEITE", "PODE_CONTER")], [R("LEITE", "CONTEM")], false)).toBe(false)
  })

  it("é fail-safe sem declaração ou com estado desconhecido", () => {
    expect(revisaoContinuaValida([R("TRIGO", "CONTEM")], [R("TRIGO", "CONTEM")], true)).toBe(false)
    expect(revisaoContinuaValida([R("TRIGO", "CONTEM")], [R("TRIGO", "CONTEM"), R("LEITE", "DESCONHECIDO")], false)).toBe(false)
  })
})
