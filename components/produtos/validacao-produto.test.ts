import { describe, expect, it } from "vitest"

import { traduzirCampoDoProduto, validarProduto } from "./validacao-produto"

const item = { insumoId: "i1", receitaId: null, quantidade: 1, unidade: "G" as const, ordem: 0 }
const nomeDoItem = () => "Farinha"

describe("validação do produto", () => {
  it("aceita um produto completo", () => {
    expect(validarProduto({ nome: "Bolo", rotuloUnidadeVenda: "un", itens: [item], precoVendaCentavos: 1500 }, nomeDoItem)).toEqual([])
  })

  it("aponta cada campo com texto que diz como corrigir", () => {
    const erros = validarProduto(
      {
        nome: " B ",
        rotuloUnidadeVenda: "un",
        itens: [{ ...item, quantidade: 0 }],
        margemAlvoPercent: 99.99,
        taxaPagamentoPercent: 3.5,
        impostoPercent: 0,
        precoVendaCentavos: 0,
      },
      nomeDoItem,
    )
    expect(erros.map((e) => e.campo)).toEqual(["nome", "itens.0.quantidade", "margemAlvoPercent", "precoVendaCentavos"])
    expect(erros[1]?.mensagem).toBe("Informe uma quantidade maior que zero para Farinha.")
    expect(erros[2]?.mensagem).toContain("96,5")
  })

  it("exige composição", () => {
    expect(validarProduto({ nome: "Bolo", rotuloUnidadeVenda: "un", itens: [] }, nomeDoItem)).toEqual([
      { campo: "itens", mensagem: "Adicione pelo menos um insumo ou receita à composição." },
    ])
  })

  it("traduz campos do 422 do servidor e ignora os desconhecidos", () => {
    expect(traduzirCampoDoProduto("itens.3.quantidade")).toBe("Informe uma quantidade maior que zero neste item.")
    expect(traduzirCampoDoProduto("nome")).toMatch(/2 a 80/)
    expect(traduzirCampoDoProduto("outro")).toBeUndefined()
  })

  it("rejeita margem >= 100%, margem > 80%, preço negativo e quantidade negativa", () => {
    const erros = validarProduto(
      {
        nome: "Brigadeiro",
        rotuloUnidadeVenda: "un",
        itens: [{ ...item, quantidade: -5 }],
        margemAlvoPercent: 150,
        taxaPagamentoPercent: 3.5,
        impostoPercent: 0,
        precoVendaCentavos: -1000,
      },
      nomeDoItem,
    )
    expect(erros).toEqual([
      { campo: "itens.0.quantidade", mensagem: "Informe uma quantidade maior que zero para Farinha." },
      { campo: "margemAlvoPercent", mensagem: "A margem precisa ser menor que 100%." },
      { campo: "precoVendaCentavos", mensagem: "O preço praticado não pode ser negativo." },
    ])
  })
})
