import { describe, expect, it } from "vitest"
import { CHAVES_ALERGENICOS } from "@/lib/domain/alergenicos"
import { agruparAlergenicosParaLeitura, estadosPadraoDaRevisao, prepararRevisao, validarRevisao } from "./revisao-alergenicos"

describe("revisão de alergênicos", () => {
  it("mantém a sequência enviada na revisão (já ordenada por quantidade na derivação)", () => {
    expect(prepararRevisao([" Arroz", "feijão ", "frango"], [{ chave: "LEITE", estado: "PODE_CONTER" }])).toEqual({
      ingredientes: ["Arroz", "feijão", "frango"],
      alergenicos: [{ chave: "LEITE", estado: "PODE_CONTER" }],
    })
  })

  it("preenche todos os alergênicos como Contém e só mantém Pode conter / Não contém", () => {
    expect(estadosPadraoDaRevisao([
      { chave: "LEITE", estado: "PODE_CONTER" },
      { chave: "TRIGO", estado: "DESCONHECIDO" },
      { chave: "OVO", estado: "NAO_CONTEM" },
    ])).toMatchObject({
      LEITE: "PODE_CONTER",
      TRIGO: "CONTEM",
      OVO: "NAO_CONTEM",
      GLUTEN: "CONTEM",
    })
    expect(Object.keys(estadosPadraoDaRevisao())).toHaveLength(CHAVES_ALERGENICOS.length)
  })

  it("identifica ingredientes ausentes e completa alergênicos com Contém", () => {
    const revisao = validarRevisao([], { LEITE: "PODE_CONTER" })
    expect(revisao.erroIngredientes).toBe("Informe pelo menos um ingrediente.")
    expect(revisao.dados.alergenicos).toEqual(
      expect.arrayContaining([
        { chave: "LEITE", estado: "PODE_CONTER" },
        { chave: "SOJA", estado: "CONTEM" },
      ]),
    )
  })

  it("agrupa leitura sem listar Não contém", () => {
    expect(agruparAlergenicosParaLeitura([
      { chave: "LEITE", estado: "CONTEM" },
      { chave: "SOJA", estado: "PODE_CONTER" },
      { chave: "OVO", estado: "NAO_CONTEM" },
    ])).toEqual({
      contem: [{ chave: "LEITE", estado: "CONTEM" }],
      podeConter: [{ chave: "SOJA", estado: "PODE_CONTER" }],
    })
  })
})
