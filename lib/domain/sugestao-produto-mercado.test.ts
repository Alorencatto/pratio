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
})
