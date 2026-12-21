import { describe, expect, it } from "vitest"

import { sugerirProdutosParaInsumo } from "./sugestao-produto-mercado"

describe("sugerirProdutosParaInsumo", () => {
  it("prioriza o produto cujo nome cobre o insumo", () => {
    const sugestoes = sugerirProdutosParaInsumo("Farinha de trigo", [
      { id: "1", nome: "Açúcar cristal 1kg" },
      { id: "2", nome: "Farinha de trigo Dona Benta 1kg" },
      { id: "3", nome: "Fermento 100g" },
    ])
    expect(sugestoes[0]?.id).toBe("2")
    expect(sugestoes[0]?.confianca).toBe("ALTA")
  })

  it("não sugere farinha láctea nem biscoito para farinha de trigo", () => {
    const sugestoes = sugerirProdutosParaInsumo("Farinha de trigo", [
      { id: "trigo", nome: "Farinha de Trigo Dona Benta Tradicional 1kg" },
      { id: "lactea", nome: "Farinha Láctea Nestlé Tradicional 210g" },
      { id: "lactea2", nome: "Farinha Láctea Italac 180g" },
      { id: "biscoito", nome: "Biscoito de Maizena Marilan com Farinha Láctea 300g" },
      { id: "mini", nome: "Mini Biscoito Marilan Maizena Farinha Láctea 300g" },
      { id: "arroz", nome: "Farinha de Arroz Urbano 1kg" },
      { id: "panko", nome: "Farinha Panko Karui 1kg" },
      { id: "melhorador", nome: "Melhorador de Farinha Fleischmann 10g" },
    ])
    expect(sugestoes.map((item) => item.id)).toEqual(["trigo"])
    expect(sugestoes.some((item) => item.confianca === "ALTA" && item.id !== "trigo")).toBe(false)
  })

  it("não sugere versões zero açúcar nem leite em pó para os insumos simples", () => {
    const acucar = sugerirProdutosParaInsumo("Açúcar refinado", [
      { id: "certo", nome: "Açúcar Refinado União Pacote 1kg" },
      { id: "zero", nome: "Refrigerante Coca-cola Zero Açúcar 1l" },
      { id: "tonica", nome: "Água Tônica Schweppes sem Açúcar 350ml" },
    ])
    expect(acucar.map((item) => item.id)).toEqual(["certo"])

    const leite = sugerirProdutosParaInsumo("Leite integral", [
      { id: "liquido", nome: "Leite Integral Longa Vida Italac 1l" },
      { id: "po", nome: "Leite em Pó Ninho Integral 380g" },
      { id: "cereal", nome: "Cereal Matinal Corn Flakes Integral Original 190g" },
    ])
    expect(leite[0]?.id).toBe("liquido")
    expect(leite.map((item) => item.id)).not.toContain("po")
    expect(leite.map((item) => item.id)).not.toContain("cereal")
  })

  it("ignora conectivos e unidades na pontuação", () => {
    const sugestoes = sugerirProdutosParaInsumo("Molho de tomate", [
      { id: "molho", nome: "Molho de Tomate Fugini Tradicional 300g" },
      { id: "barbecue", nome: "Molho Barbecue Heinz 397g" },
    ])
    expect(sugestoes.map((item) => item.id)).toEqual(["molho"])
    expect(sugestoes[0]?.confianca).toBe("ALTA")
  })
})
