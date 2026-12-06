import { describe, expect, it } from "vitest"

import { listarDatasDoPeriodo, montarQuadroPorDia } from "./producao-quadro"

const produtos = new Map([
  ["p1", { id: "p1", nome: "Bolo de Cenoura", custoTotalCentavos: 1200 }],
  ["p2", { id: "p2", nome: "Pão Integral", custoTotalCentavos: 800 }],
])

describe("producao-quadro", () => {
  it("lista todas as datas do período inclusive nas duas pontas", () => {
    expect(listarDatasDoPeriodo("2026-12-07", "2026-12-09")).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
    ])
  })

  it("monta colunas por dia destacando hoje e marcando dias sem pedido como livres", () => {
    const colunas = montarQuadroPorDia({
      periodo: { de: "2026-12-07", ate: "2026-12-09" },
      hoje: "2026-12-08",
      pedidos: [
        {
          id: "ped-1",
          numero: 1,
          status: "CONFIRMADO",
          dataEntrega: "2026-12-07",
          clienteNome: "Ana",
          itens: [{ produtoId: "p1", quantidade: 2 }],
        },
        {
          id: "ped-2",
          numero: 2,
          status: "PRONTO",
          dataEntrega: "2026-12-07",
          clienteNome: "Bia",
          itens: [{ produtoId: "p1", quantidade: 2 }],
        },
      ],
      produtos,
      verCusto: true,
    })

    expect(colunas).toHaveLength(3)
    expect(colunas[0]).toMatchObject({
      data: "2026-12-07",
      ehHoje: false,
      ehLivre: false,
      totalUnidades: 4,
    })
    expect(colunas[0]?.cartoes[0]).toMatchObject({
      produtoId: "p1",
      quantidadePlanejada: 4,
      quantidadeConcluida: 2,
      unidadesEmPedidosProntos: 2,
      fonteProgresso: "pedidos",
      divergente: false,
      textoProgresso: "2 de 4 unidades em pedidos prontos",
      custoEstimadoCentavos: 4800,
    })
    expect(colunas[0]?.cartoes[0]?.pedidos).toHaveLength(2)

    expect(colunas[1]).toMatchObject({
      data: "2026-12-08",
      ehHoje: true,
      ehLivre: true,
      totalUnidades: 0,
      cartoes: [],
    })
    expect(colunas[2]).toMatchObject({
      data: "2026-12-09",
      ehHoje: false,
      ehLivre: true,
      totalUnidades: 0,
    })
  })

  it("usa a ordem de produção quando Estoque está ativo e informa divergência se houver", () => {
    const ordensPorData = new Map([
      [
        "2026-12-08" as const,
        new Map([["p1", { qtdeProduzida: 3, status: "EM_ANDAMENTO" as const }]]),
      ],
    ])

    const colunas = montarQuadroPorDia({
      periodo: { de: "2026-12-08", ate: "2026-12-08" },
      hoje: "2026-12-08",
      pedidos: [
        {
          id: "ped-1",
          numero: 10,
          status: "CONFIRMADO",
          dataEntrega: "2026-12-08",
          itens: [{ produtoId: "p1", quantidade: 4 }],
        },
      ],
      produtos,
      ordensPorData,
    })

    const cartao = colunas[0]?.cartoes[0]
    expect(cartao).toMatchObject({
      quantidadePlanejada: 4,
      quantidadeConcluida: 3,
      unidadesEmPedidosProntos: 0,
      fonteProgresso: "ordem",
      divergente: true,
      textoProgresso: "3 de 4 unidades na ordem de produção · 0 em pedidos prontos",
    })
    expect(cartao?.custoEstimadoCentavos).toBeUndefined()
  })

  it("usa a marcação leve quando não há ordem (RF-509)", () => {
    const marcacoesPorData = new Map([
      ["2026-12-08" as const, new Map([["p1", 2]])],
    ])
    const colunas = montarQuadroPorDia({
      periodo: { de: "2026-12-08", ate: "2026-12-08" },
      hoje: "2026-12-08",
      pedidos: [
        {
          id: "ped-1",
          numero: 1,
          status: "CONFIRMADO",
          dataEntrega: "2026-12-08",
          itens: [{ produtoId: "p1", quantidade: 4 }],
        },
      ],
      produtos,
      marcacoesPorData,
    })
    expect(colunas[0]?.cartoes[0]).toMatchObject({
      quantidadeConcluida: 2,
      fonteProgresso: "marcacao",
      textoProgresso: "2 de 4 unidades marcadas como produzidas",
    })
  })

  it("agrega múltiplos itens do mesmo produto dentro de um mesmo pedido sem duplicar origem", () => {
    const colunas = montarQuadroPorDia({
      periodo: { de: "2026-12-08", ate: "2026-12-08" },
      hoje: "2026-12-08",
      pedidos: [
        {
          id: "ped-1",
          numero: 5,
          status: "ENTREGUE",
          dataEntrega: "2026-12-08",
          clienteNome: "Carlos",
          itens: [
            { produtoId: "p2", quantidade: 2 },
            { produtoId: "p2", quantidade: 3 },
          ],
        },
      ],
      produtos,
    })

    const cartao = colunas[0]?.cartoes[0]
    expect(cartao?.quantidadePlanejada).toBe(5)
    expect(cartao?.unidadesEmPedidosProntos).toBe(5)
    expect(cartao?.pedidos).toEqual([
      { id: "ped-1", numero: 5, status: "ENTREGUE", clienteNome: "Carlos", quantidade: 5 },
    ])
  })
})
