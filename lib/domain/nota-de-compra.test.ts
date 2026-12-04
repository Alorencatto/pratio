import { describe, expect, it } from "vitest"
import {
  quantidadeNaBaseDaNota,
  precoEmbalagemDaNota,
  sugerirFornecedorDaNota,
  sugerirInsumoDaNota,
} from "./nota-de-compra"

describe("sugerirInsumoDaNota", () => {
  const insumos = [
    { id: "1", nome: "Farinha de trigo" },
    { id: "2", nome: "Açúcar cristal" },
    { id: "3", nome: "Farinha integral" },
  ]

  it("escolhe o nome com mais palavras em comum", () => {
    expect(sugerirInsumoDaNota("FARINHA DE TRIGO TIPO 1 1KG", insumos)).toEqual({
      id: "1",
      nome: "Farinha de trigo",
    })
  })

  it("ignora descrição sem correspondência", () => {
    expect(sugerirInsumoDaNota("Refrigerante cola 2L", insumos)).toBeNull()
  })
})

describe("quantidadeNaBaseDaNota", () => {
  it("converte kg para g", () => {
    expect(quantidadeNaBaseDaNota(1.5, "KG", "G")).toBe("1500.000")
  })

  it("recusa massa quando o insumo é em ml", () => {
    expect(quantidadeNaBaseDaNota(1, "KG", "ML")).toBeNull()
  })

  it("recusa fração em unidades", () => {
    expect(quantidadeNaBaseDaNota(1.5, "UN", "UN")).toBeNull()
  })
})

describe("precoEmbalagemDaNota", () => {
  it("calcula o preço equivalente da embalagem", () => {
    // 2000 centavos por 1000 g → embalagem de 500 g = 1000 centavos
    expect(precoEmbalagemDaNota(2000, 1000, 500)).toBe(1000)
  })

  it("recusa valores inválidos", () => {
    expect(precoEmbalagemDaNota(0, 1000, 500)).toBeNull()
  })
})

describe("sugerirFornecedorDaNota", () => {
  const fornecedores = [
    { id: "a", nome: "Mercado Bom" },
    { id: "b", nome: "Atacado Central" },
  ]

  it("sugere pelo nome normalizado", () => {
    expect(sugerirFornecedorDaNota("MERCADO BOM LTDA", fornecedores)).toBe("a")
  })
})
