import { describe, expect, it } from "vitest"

import { classificarTipoProdutoMercado, tiposDeProdutoCompativeis } from "./tipo-produto-mercado"

describe("classificarTipoProdutoMercado", () => {
  it("separa farinha de trigo, farinha láctea e biscoito", () => {
    expect(classificarTipoProdutoMercado("Farinha de Trigo Dona Benta 1kg")).toBe("FARINHA_TRIGO")
    expect(classificarTipoProdutoMercado("Farinha Láctea Nestlé 210g")).toBe("FARINHA_LACTEA")
    expect(classificarTipoProdutoMercado("Biscoito com Farinha Láctea Mini Maizena 300g")).toBe("BISCOITO")
    expect(classificarTipoProdutoMercado("Mini Biscoito Marilan Farinha Láctea 300g")).toBe("BISCOITO")
  })

  it("não confunde bebidas sem açúcar e leite em pó com o insumo simples", () => {
    expect(classificarTipoProdutoMercado("Açúcar Refinado União Pacote 1kg")).toBe("ACUCAR")
    expect(classificarTipoProdutoMercado("Refrigerante Coca-cola Zero Açúcar 1l")).toBe("REFRIGERANTE")
    expect(classificarTipoProdutoMercado("Leite em Pó Ninho Integral 380g")).toBe("LEITE_EM_PO")
    expect(classificarTipoProdutoMercado("Leite Integral Longa Vida Italac 1l")).toBe("LEITE_LIQUIDO")
    expect(classificarTipoProdutoMercado("Couve Manteiga Campo Alegre Unidade")).toBe("OUTRO")
    expect(classificarTipoProdutoMercado("Margarina Claybom Sabor Manteiga 1kg")).toBe("MARGARINA")
    expect(classificarTipoProdutoMercado("Farinha De Trigo Dona Benta Papel 1kg")).toBe("FARINHA_TRIGO")
    expect(classificarTipoProdutoMercado("Papel Higiênico Neve 12 Unidades")).toBe("OUTRO")
  })

  it("reconhece não alimentos e mantém tipo desconhecido como neutro", () => {
    expect(classificarTipoProdutoMercado("Creme Dental Sendodyne 90g com 3 Unidades")).toBe("OUTRO")
    expect(classificarTipoProdutoMercado("Fertilizante Farinha de Osso 500g")).toBe("OUTRO")
    expect(classificarTipoProdutoMercado("Trigo para Kibe Angélica 500g")).toBe("OUTRO")
    expect(tiposDeProdutoCompativeis("FARINHA_TRIGO", classificarTipoProdutoMercado("Trigo para Kibe Angélica 500g"))).toBe(false)
    expect(classificarTipoProdutoMercado("Alface crespa")).toBeNull()
    expect(tiposDeProdutoCompativeis(null, "FARINHA_TRIGO")).toBe(true)
  })

  it("bloqueia tipos incompatíveis e aceita farinha genérica", () => {
    expect(tiposDeProdutoCompativeis("FARINHA_TRIGO", "FARINHA_LACTEA")).toBe(false)
    expect(tiposDeProdutoCompativeis("FARINHA_TRIGO", "BISCOITO")).toBe(false)
    expect(tiposDeProdutoCompativeis("FARINHA_GENERICA", "FARINHA_TRIGO")).toBe(true)
    expect(tiposDeProdutoCompativeis("LEITE_LIQUIDO", "LEITE_EM_PO")).toBe(false)
    expect(tiposDeProdutoCompativeis("MOLHO_TOMATE", "MOLHO")).toBe(false)
    expect(tiposDeProdutoCompativeis("MOLHO", "MOLHO_TOMATE")).toBe(true)
  })
})
