import { describe, expect, it } from "vitest"

import { traduzirCampoDaReceita, validarReceita } from "./validacao-receita"

const item = { insumoId: "f", subReceitaId: null, quantidade: 0, unidade: "G" as const, quantidadeEhBruta: true, ordem: 0 }

describe("validação da receita", () => {
  it("aponta nome, rendimento, perda e quantidade com texto de correção", () => {
    const erros = validarReceita({ nome: "", rendimentoQtde: 0, perdaPercent: 100, itens: [item] }, () => "Farinha")
    expect(erros.map((e) => e.campo)).toEqual(["nome", "rendimentoQtde", "perdaPercent", "itens.0.quantidade"])
    expect(erros[3]?.mensagem).toContain("Farinha")
  })

  it("traduz o 422 do servidor", () => {
    expect(traduzirCampoDaReceita("perdaPercent")).toMatch(/99,99/)
    expect(traduzirCampoDaReceita("itens.2.unidade")).toMatch(/unidade compatível/)
    expect(traduzirCampoDaReceita("x")).toBeUndefined()
  })
})
