import { describe, expect, it } from "vitest"

import {
  descreverPedidoNaFolha,
  montarFolhaDeProducao,
  urlDaFolhaDeProducao,
} from "./producao-impressao"
import type { ColunaDoQuadroDeProducao } from "./producao-quadro"

function coluna(parcial: Partial<ColunaDoQuadroDeProducao> & Pick<ColunaDoQuadroDeProducao, "data" | "cartoes">): ColunaDoQuadroDeProducao {
  const totalUnidades = parcial.totalUnidades ?? parcial.cartoes.reduce((s, c) => s + c.quantidadePlanejada, 0)
  return {
    ehHoje: false,
    ehLivre: parcial.cartoes.length === 0,
    totalUnidades,
    ...parcial,
  }
}

describe("producao-impressao", () => {
  it("omite dias livres e agrega totais sem inventar custo", () => {
    const folha = montarFolhaDeProducao([
      coluna({
        data: "2026-12-07",
        cartoes: [
          {
            produtoId: "p1",
            nome: "Bolo",
            data: "2026-12-07",
            quantidadePlanejada: 4,
            quantidadeConcluida: 0,
            unidadesEmPedidosProntos: 0,
            fonteProgresso: "pedidos",
            divergente: false,
            textoProgresso: "",
            pedidos: [
              { id: "a", numero: 1, status: "CONFIRMADO", clienteNome: "Ana", quantidade: 2 },
              { id: "b", numero: 2, status: "CONFIRMADO", clienteNome: "Bia", quantidade: 2 },
            ],
          },
        ],
      }),
      coluna({ data: "2026-12-08", cartoes: [], ehLivre: true, totalUnidades: 0 }),
    ])

    expect(folha.dias).toHaveLength(1)
    expect(folha.totalUnidades).toBe(4)
    expect(folha.pedidosDistintos).toBe(2)
    expect(folha.custoEstimadoCentavos).toBeUndefined()
    expect(folha.dias[0]?.produtos[0]).toMatchObject({
      pedidos: [
        { id: "a", numero: 1, clienteNome: "Ana", quantidade: 2 },
        { id: "b", numero: 2, clienteNome: "Bia", quantidade: 2 },
      ],
      insumos: [],
      preparos: [],
    })
    expect(folha.dias[0]?.produtos[0]).not.toHaveProperty("custoEstimadoCentavos")
  })

  it("escala insumos da ficha e só inclui preparo quando pedido; nunca inventa custo", () => {
    const folha = montarFolhaDeProducao(
      [
        coluna({
          data: "2026-12-07",
          cartoes: [
            {
              produtoId: "p1",
              nome: "Bolo",
              data: "2026-12-07",
              quantidadePlanejada: 3,
              quantidadeConcluida: 0,
              unidadesEmPedidosProntos: 0,
              fonteProgresso: "pedidos",
              divergente: false,
              textoProgresso: "",
              pedidos: [{ id: "a", numero: 1, status: "CONFIRMADO", clienteNome: null, quantidade: 3 }],
            },
          ],
        }),
      ],
      {
        incluirPreparo: true,
        fichas: {
          p1: {
            insumos: [{ nome: "Farinha", unidade: "G", quantidadePorUnidade: 100 }],
            preparos: [
              { nome: "Massa", modoPreparo: "Misturar e assar.", tempoPreparoMin: 40 },
            ],
          },
        },
      },
    )

    const produto = folha.dias[0]?.produtos[0]
    expect(produto?.insumos).toEqual([{ nome: "Farinha", unidade: "G", quantidade: 300 }])
    expect(produto?.preparos).toEqual([
      { nome: "Massa", modoPreparo: "Misturar e assar.", tempoPreparoMin: 40 },
    ])
    expect(produto).not.toHaveProperty("custoEstimadoCentavos")
    expect(folha.custoEstimadoCentavos).toBeUndefined()
    expect(JSON.stringify(folha)).not.toMatch(/custo/i)

    const semPreparo = montarFolhaDeProducao(
      [
        coluna({
          data: "2026-12-07",
          cartoes: [
            {
              produtoId: "p1",
              nome: "Bolo",
              data: "2026-12-07",
              quantidadePlanejada: 3,
              quantidadeConcluida: 0,
              unidadesEmPedidosProntos: 0,
              fonteProgresso: "pedidos",
              divergente: false,
              textoProgresso: "",
              pedidos: [],
            },
          ],
        }),
      ],
      {
        fichas: {
          p1: {
            insumos: [{ nome: "Farinha", unidade: "G", quantidadePorUnidade: 100 }],
            preparos: [{ nome: "Massa", modoPreparo: "Misturar.", tempoPreparoMin: 40 }],
          },
        },
      },
    )
    expect(semPreparo.dias[0]?.produtos[0]?.preparos).toEqual([])
    expect(semPreparo.dias[0]?.produtos[0]?.insumos).toEqual([
      { nome: "Farinha", unidade: "G", quantidade: 300 },
    ])
  })

  it("soma custo só quando os cartões já trazem o campo (D50)", () => {
    const folha = montarFolhaDeProducao([
      coluna({
        data: "2026-12-07",
        cartoes: [
          {
            produtoId: "p1",
            nome: "Bolo",
            data: "2026-12-07",
            quantidadePlanejada: 2,
            quantidadeConcluida: 0,
            unidadesEmPedidosProntos: 0,
            fonteProgresso: "pedidos",
            divergente: false,
            textoProgresso: "",
            custoEstimadoCentavos: 2400,
            pedidos: [{ id: "a", numero: 1, status: "CONFIRMADO", clienteNome: null, quantidade: 2 }],
          },
          {
            produtoId: "p2",
            nome: "Pão",
            data: "2026-12-07",
            quantidadePlanejada: 1,
            quantidadeConcluida: 0,
            unidadesEmPedidosProntos: 0,
            fonteProgresso: "pedidos",
            divergente: false,
            textoProgresso: "",
            custoEstimadoCentavos: 800,
            pedidos: [{ id: "a", numero: 1, status: "CONFIRMADO", clienteNome: null, quantidade: 1 }],
          },
        ],
      }),
    ])

    expect(folha.custoEstimadoCentavos).toBe(3200)
    expect(folha.pedidosDistintos).toBe(1)
  })

  it("descreve pedido e monta a URL da folha", () => {
    expect(descreverPedidoNaFolha({ id: "a", numero: 12, clienteNome: " Ana ", quantidade: 4 })).toBe(
      "#12 · Ana (4)",
    )
    expect(descreverPedidoNaFolha({ id: "a", numero: 3, clienteNome: null, quantidade: 1 })).toBe(
      "#3 · Sem cliente (1)",
    )
    expect(
      urlDaFolhaDeProducao({ de: "2026-12-07", ate: "2026-12-09", incluirPendentes: true }),
    ).toBe("/producao/imprimir?de=2026-12-07&ate=2026-12-09&incluirPendentes=true")
    expect(
      urlDaFolhaDeProducao({
        de: "2026-12-07",
        ate: "2026-12-09",
        incluirPendentes: false,
        incluirPreparo: true,
      }),
    ).toBe("/producao/imprimir?de=2026-12-07&ate=2026-12-09&incluirPendentes=false&incluirPreparo=true")
  })
})
