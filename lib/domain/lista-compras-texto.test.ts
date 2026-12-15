import { describe, expect, it } from "vitest"

import {
  agruparPorCategoria,
  agruparPorFornecedor,
  descreverEmbalagens,
  descreverPeriodo,
  formatarQuantidade,
  montarTextoDaLista,
  SEM_FORNECEDOR,
  type ListaParaExportar,
} from "@/lib/domain/lista-compras-texto"

const comCusto: ListaParaExportar = {
  titulo: "Compras de 01/12/2026 a 07/12/2026",
  versao: 2,
  periodo: { de: "2026-12-01", ate: "2026-12-07" },
  incluirPendentes: true,
  geradaEm: "2026-12-01T12:00:00.000Z",
  custoEstimadoCentavos: 2500,
  itens: [
    { nome: "Farinha", categoria: "Secos", fornecedor: "Moinho Sul", unidade: "G", quantidadeNecessaria: 1600, embalagem: { quantidade: 1000, precoCentavos: 500 }, embalagens: 2, comprado: true, custoEstimadoCentavos: 1000 },
    { nome: "Caixa", categoria: null, fornecedor: null, unidade: "UN", quantidadeNecessaria: 5, embalagem: { quantidade: 10, precoCentavos: 1500 }, embalagens: 1, comprado: false, custoEstimadoCentavos: 1500 },
    { nome: "Açúcar", categoria: "Secos", fornecedor: "Moinho Sul", unidade: "G", quantidadeNecessaria: 500, embalagem: { quantidade: 1000, precoCentavos: 400 }, embalagens: 1, comprado: false, custoEstimadoCentavos: 400 },
  ],
}

function semCusto(lista: ListaParaExportar): ListaParaExportar {
  return {
    ...lista,
    custoEstimadoCentavos: undefined,
    itens: lista.itens.map(({ custoEstimadoCentavos: _custo, embalagem, ...resto }) => ({ ...resto, embalagem: { quantidade: embalagem.quantidade } })),
  }
}

describe("formatação da lista de compras RF-508", () => {
  it("arredonda g/ml/un para cima em inteiros e kg/L com até 2 casas", () => {
    expect(formatarQuantidade(157.143, "G")).toBe("158 g")
    expect(formatarQuantidade(250, "G")).toBe("250 g")
    expect(formatarQuantidade(1250, "G")).toBe("1,25 kg")
    expect(formatarQuantidade(1600, "G")).toBe("1,6 kg")
    expect(formatarQuantidade(1000, "ML")).toBe("1 L")
    expect(formatarQuantidade(500.5, "ML")).toBe("501 ml")
    expect(formatarQuantidade(0.5, "UN")).toBe("1 un")
    expect(formatarQuantidade(12, "UN")).toBe("12 un")
  })

  it("descreve embalagens no singular e no plural e o período em formato brasileiro", () => {
    expect(descreverEmbalagens({ embalagens: 1, embalagem: { quantidade: 1000 }, unidade: "G" })).toBe("1 embalagem de 1 kg")
    expect(descreverEmbalagens({ embalagens: 3, embalagem: { quantidade: 500 }, unidade: "G" })).toBe("3 embalagens de 500 g")
    expect(descreverPeriodo({ periodo: { de: "2026-12-01", ate: "2026-12-01" } })).toBe("01/12/2026")
    expect(descreverPeriodo({ periodo: { de: "2026-12-01", ate: "2026-12-07" } })).toBe("01/12/2026 a 07/12/2026")
  })

  it("agrupa por categoria e põe itens sem categoria em um grupo próprio", () => {
    expect(agruparPorCategoria(comCusto.itens).map((g) => [g.categoria, g.itens.length])).toEqual([
      ["Secos", 2],
      ["Sem categoria", 1],
    ])
  })

  it("agrupa por fornecedor e deixa Sem fornecedor por último (#199)", () => {
    expect(agruparPorFornecedor(comCusto.itens).map((g) => [g.fornecedor, g.itens.map((i) => i.nome)])).toEqual([
      ["Moinho Sul", ["Açúcar", "Farinha"]],
      [SEM_FORNECEDOR, ["Caixa"]],
    ])
  })
})

describe("texto da lista de compras RF-508", () => {
  it("traz período, versão, pendentes, itens, estado e, com custo, custo por item e total", () => {
    const texto = montarTextoDaLista(comCusto)
    expect(texto).toContain("*Compras de 01/12/2026 a 07/12/2026*")
    expect(texto).toContain("Período: 01/12/2026 a 07/12/2026 · versão 2")
    expect(texto).toContain("Pedidos pendentes: incluídos")
    expect(texto).toContain("[x] Farinha: 1,6 kg (2 embalagens de 1 kg) · R$ 10,00")
    expect(texto).toContain("[ ] Caixa: 5 un (1 embalagem de 10 un) · R$ 15,00")
    expect(texto).toContain("1 de 3 itens comprados")
    expect(texto).toContain("Custo estimado: R$ 25,00")
  })

  it("agrupa o texto por fornecedor sem mudar a versão (#199)", () => {
    const texto = montarTextoDaLista(comCusto, "fornecedor")
    expect(texto).toContain("versão 2")
    expect(texto.indexOf("*Moinho Sul*")).toBeLessThan(texto.indexOf(`*${SEM_FORNECEDOR}*`))
    expect(texto).toContain("[ ] Açúcar: 500 g (1 embalagem de 1 kg) · R$ 4,00")
  })

  it("sem custo na entrada não há R$ em lugar nenhum do texto (D50)", () => {
    const texto = montarTextoDaLista(semCusto(comCusto))
    expect(texto).toContain("Farinha: 1,6 kg (2 embalagens de 1 kg)")
    expect(texto).not.toContain("R$")
    expect(texto.toLowerCase()).not.toContain("custo")
  })
})
