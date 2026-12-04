import { describe, expect, it } from "vitest"
import { esquemaCompraPorNota } from "./compra"
import { esquemaListaEstoque } from "./estoque"

describe("esquemaCompraPorNota", () => {
  const base = {
    id: "11111111-1111-4111-8111-111111111111",
    data: "2026-12-04",
    fornecedorId: null,
    observacoes: "Nota do mercado",
  }

  it("aceita item vinculado e item novo", () => {
    const dados = esquemaCompraPorNota.parse({
      ...base,
      itens: [
        {
          modo: "existente",
          insumoId: "insumo-1",
          unidadeBase: "G",
          quantidade: "1000.000",
          precoTotalCentavos: 1500,
          atualizaCusto: false,
        },
        {
          modo: "novo",
          nome: "Açúcar",
          unidadeEntrada: "KG",
          embalagemQuantidade: 1,
          embalagemPrecoCentavos: 800,
          quantidade: "1000.000",
          precoTotalCentavos: 800,
          atualizaCusto: true,
        },
      ],
    })
    expect(dados.itens).toHaveLength(2)
  })

  it("recusa dois vínculos ao mesmo insumo", () => {
    expect(
      esquemaCompraPorNota.safeParse({
        ...base,
        itens: [
          {
            modo: "existente",
            insumoId: "mesmo",
            unidadeBase: "G",
            quantidade: "1",
            precoTotalCentavos: 100,
            atualizaCusto: false,
          },
          {
            modo: "existente",
            insumoId: "mesmo",
            unidadeBase: "G",
            quantidade: "2",
            precoTotalCentavos: 200,
            atualizaCusto: false,
          },
        ],
      }).success,
    ).toBe(false)
  })
})

describe("esquemaListaEstoque", () => {
  it("usa limite 15 e situacao todos por padrão", () => {
    expect(esquemaListaEstoque.parse({})).toMatchObject({ limite: 15, situacao: "todos" })
    expect(esquemaListaEstoque.parse({ situacao: "abaixo", limite: "20" })).toMatchObject({
      situacao: "abaixo",
      limite: 20,
    })
  })
})
