import { describe, expect, it, vi } from "vitest"
import { projetarNecessidades, type PlanoCalculado } from "@/lib/services/producao"
import { projetarFichasTecnicas } from "@/lib/services/producao-quadro"

vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant: vi.fn() }))

function plano(minimo: string): PlanoCalculado {
  return {
    periodo: { de: "2026-12-05", ate: "2026-12-05", incluirPendentes: false },
    fuso: "America/Sao_Paulo", estoqueAtivo: minimo !== "0", statusConsiderados: [], pedidos: [],
    plano: { pedidosIds: [], linhas: [], totaisPorProduto: [], necessidades: [] },
    produtos: new Map(), catalogo: { produtos: new Map(), receitas: new Map(), insumos: new Map() },
    insumos: new Map([["caixa", { id: "caixa", nome: "Caixa", tipo: "EMBALAGEM", unidade: "UN", categoria: null, fornecedorPadrao: null, saldo: "1", minimo, embalagemQtde: "1", embalagemPrecoCentavos: 250 }]]),
  }
}

function planoComFicha(): PlanoCalculado {
  return {
    periodo: { de: "2026-12-05", ate: "2026-12-05", incluirPendentes: false },
    fuso: "America/Sao_Paulo",
    estoqueAtivo: false,
    statusConsiderados: [],
    pedidos: [],
    plano: {
      pedidosIds: [],
      linhas: [],
      totaisPorProduto: [{ produtoId: "p1", quantidade: 2, porData: [{ data: "2026-12-05", quantidade: 2 }] }],
      necessidades: [],
    },
    produtos: new Map([["p1", { id: "p1", nome: "Bolo", custoTotalCentavos: 1200 }]]),
    catalogo: {
      produtos: new Map([
        [
          "p1",
          {
            id: "p1",
            nome: "Bolo",
            itens: [{ receitaId: "r1", quantidade: 1, unidade: "UN" }],
          },
        ],
      ]),
      receitas: new Map([
        [
          "r1",
          {
            id: "r1",
            nome: "Massa",
            rendimentoQtde: 1,
            rendimentoUnidade: "UN",
            perdaPercent: 0,
            modoPreparo: "Misturar e assar.",
            tempoPreparoMin: 40,
            itens: [
              { insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true },
              { subReceitaId: "r2", quantidade: 1, unidade: "UN", quantidadeEhBruta: true },
            ],
          },
        ],
        [
          "r2",
          {
            id: "r2",
            nome: "Creme",
            rendimentoQtde: 1,
            rendimentoUnidade: "UN",
            perdaPercent: 0,
            modoPreparo: "",
            tempoPreparoMin: 10,
            itens: [{ insumoId: "leite", quantidade: 50, unidade: "ML", quantidadeEhBruta: true }],
          },
        ],
      ]),
      insumos: new Map([
        ["farinha", { id: "farinha", nome: "Farinha", unidadeBase: "G", fatorCorrecao: 1 }],
        ["leite", { id: "leite", nome: "Leite", unidadeBase: "ML", fatorCorrecao: 1 }],
      ]),
    },
    insumos: new Map(),
  }
}

describe("projeção de compras RF-503/504", () => {
  it("inclui mínimo sem demanda e separa custos", () => {
    const resultado = projetarNecessidades(plano("50"), true)
    expect(resultado.necessidades[0]).toMatchObject({ quantidadeNecessaria: 0, quantidadeAComprar: 49, motivo: "reposicao_minimo" })
    expect(resultado).toMatchObject({ custoEstimadoCentavos: 12250, custoProducaoCentavos: 0, custoReposicaoCentavos: 12250 })
  })
  it("não expõe custos à Cozinha e não inclui mínimo sem Estoque", () => {
    const cozinha = projetarNecessidades(plano("50"), false)
    expect(JSON.stringify(cozinha)).not.toMatch(/precoCentavos|custo/i)
    expect(cozinha.necessidades[0].motivo).toBe("reposicao_minimo")
    expect(projetarNecessidades(plano("0"), false).necessidades).toHaveLength(0)
  })
})

describe("projetarFichasTecnicas (#194)", () => {
  it("traz preparo da receita e da sub-receita sem campos de custo", () => {
    const fichas = projetarFichasTecnicas(planoComFicha())
    expect(fichas.p1?.preparos).toEqual([
      {
        receitaId: "r1",
        nome: "Massa",
        modoPreparo: "Misturar e assar.",
        tempoPreparoMin: 40,
      },
      {
        receitaId: "r2",
        nome: "Creme",
        modoPreparo: null,
        tempoPreparoMin: 10,
      },
    ])
    expect(fichas.p1?.insumos.map((i) => i.nome).sort()).toEqual(["Farinha", "Leite"])
    expect(JSON.stringify(fichas)).not.toMatch(/custo|preco/i)
  })
})
