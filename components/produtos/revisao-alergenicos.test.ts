import { describe, expect, it } from "vitest"
import { prepararRevisao, validarRevisao } from "./revisao-alergenicos"

describe("revisão de alergênicos", () => {
  it("preserva a ordem dos ingredientes e não declara ausências automaticamente", () => {
    expect(prepararRevisao(" Arroz, feijão , frango ", [{ chave: "LEITE", estado: "PODE_CONTER" }])).toEqual({
      ingredientes: ["Arroz", "feijão", "frango"],
      alergenicos: [{ chave: "LEITE", estado: "PODE_CONTER" }],
    })
  })
})

it("identifica ingredientes ausentes e alergênicos sem confirmação", () => {
  const revisao = validarRevisao("", { LEITE: "DESCONHECIDO", SOJA: "CONTEM" })
  expect(revisao.erroIngredientes).toBe("Informe pelo menos um ingrediente.")
  expect(revisao.pendentes).toContain("LEITE")
  expect(revisao.pendentes).not.toContain("SOJA")
})
