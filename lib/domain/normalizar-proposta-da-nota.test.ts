import { describe, expect, it } from "vitest"
import {
  centavosDaProposta,
  dataDaProposta,
  extrairJsonDaResposta,
  normalizarPropostaDaNota,
} from "./normalizar-proposta-da-nota"

describe("centavosDaProposta", () => {
  it("mantém inteiros como centavos", () => {
    expect(centavosDaProposta(1299)).toBe(1299)
  })

  it("converte reais com decimais", () => {
    expect(centavosDaProposta(12.99)).toBe(1299)
    expect(centavosDaProposta("12,99")).toBe(1299)
    expect(centavosDaProposta("R$ 3,50")).toBe(350)
  })
})

describe("dataDaProposta", () => {
  it("aceita ISO e BR", () => {
    expect(dataDaProposta("2026-12-04")).toBe("2026-12-04")
    expect(dataDaProposta("04/12/2026")).toBe("2026-12-04")
    expect(dataDaProposta("04-12-2026")).toBe("2026-12-04")
  })
})

describe("extrairJsonDaResposta", () => {
  it("remove cercas markdown", () => {
    expect(extrairJsonDaResposta('```json\n{"itens":[]}\n```')).toEqual({ itens: [] })
  })

  it("recorta JSON embutido em texto", () => {
    expect(extrairJsonDaResposta('Aqui está:\n{"estabelecimento":"X","itens":[]}\nFim')).toEqual({
      estabelecimento: "X",
      itens: [],
    })
  })
})

describe("normalizarPropostaDaNota", () => {
  it("aceita aliases, unidades em minúsculo e preço em reais", () => {
    expect(
      normalizarPropostaDaNota({
        loja: " Mercado Bom ",
        dataCompra: "04/12/2026",
        items: [
          {
            nome: "Farinha 1kg",
            qtd: "2",
            un: "kg",
            preco: "15,90",
            tamanhoEmbalagem: 1,
            tamanhoUnidade: "KG",
          },
          { descricao: "" },
        ],
      }),
    ).toEqual({
      estabelecimento: "Mercado Bom",
      data: "2026-12-04",
      itens: [
        {
          descricao: "Farinha 1kg",
          quantidade: 2,
          unidade: "KG",
          precoTotalCentavos: 1590,
          embalagemQuantidade: 1,
          embalagemUnidade: "KG",
        },
      ],
    })
  })

  it("aceita array raiz de itens", () => {
    expect(normalizarPropostaDaNota([{ descricao: "Ovo", quantidade: 12, unidade: "UN", precoTotalCentavos: 900 }])).toEqual({
      estabelecimento: null,
      data: null,
      itens: [
        {
          descricao: "Ovo",
          quantidade: 12,
          unidade: "UN",
          precoTotalCentavos: 900,
          embalagemQuantidade: null,
          embalagemUnidade: null,
        },
      ],
    })
  })
})
