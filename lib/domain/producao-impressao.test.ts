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
    expect(folha.dias[0]?.produtos[0]?.pedidos).toEqual([
      { id: "a", numero: 1, clienteNome: "Ana", quantidade: 2 },
      { id: "b", numero: 2, clienteNome: "Bia", quantidade: 2 },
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

  it("leva insumos do dia e só inclui preparo quando pedido", () => {
    const colunas = [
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
            pedidos: [],
          },
        ],
      }),
    ]
    const fichas = {
      p1: {
        insumos: [{ nome: "Farinha", unidade: "G" as const, quantidadePorUnidade: 250 }],
        preparos: [{ nome: "Massa", modoPreparo: "Misture e asse.", tempoPreparoMin: 30 }],
      },
    }

    const semPreparo = montarFolhaDeProducao(colunas, fichas)
    expect(semPreparo.dias[0]?.produtos[0]?.insumos).toEqual([{ nome: "Farinha", unidade: "G", quantidade: 500 }])
    expect(semPreparo.dias[0]?.produtos[0]?.preparos).toEqual([])
    expect(semPreparo.preparos).toEqual([])

    const comLista = montarFolhaDeProducao(colunas, fichas, {}, [
      {
        receitaId: "massa",
        nome: "Massa",
        unidade: "UN",
        papel: "RECEITA",
        quantidadeNecessaria: "2",
        rendimento: "1",
        fornadas: 2,
        sobra: "0",
      },
    ])
    expect(comLista.preparos).toHaveLength(1)

    const comPreparo = montarFolhaDeProducao(colunas, fichas, { incluirPreparo: true })
    expect(comPreparo.dias[0]?.produtos[0]?.preparos).toEqual([
      { nome: "Massa", modoPreparo: "Misture e asse.", tempoPreparoMin: 30 },
    ])

    const semPreenchimento = montarFolhaDeProducao(
      colunas,
      {
        p1: {
          insumos: fichas.p1.insumos,
          preparos: [{ nome: "Cobertura", modoPreparo: "   ", tempoPreparoMin: null }],
        },
      },
      { incluirPreparo: true },
    )
    expect(semPreenchimento.dias[0]?.produtos[0]?.preparos).toEqual([])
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
