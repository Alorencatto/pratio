import { describe, expect, it, vi } from "vitest"

import type { PlanoCalculado } from "@/lib/services/producao"
import { projetarFichasTecnicas } from "@/lib/services/producao-quadro"

vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant: vi.fn() }))

function planoDeTeste(): PlanoCalculado {
  return {
    periodo: { de: "2026-12-07", ate: "2026-12-07", incluirPendentes: false },
    fuso: "America/Sao_Paulo",
    estoqueAtivo: false,
    statusConsiderados: [],
    pedidos: [],
    plano: {
      pedidosIds: [],
      linhas: [],
      totaisPorProduto: [{ produtoId: "bolo", quantidade: 2, porData: [] }],
      necessidades: [],
    },
    produtos: new Map([["bolo", { id: "bolo", nome: "Bolo", custoTotalCentavos: 999 }]]),
    catalogo: {
      produtos: new Map([
        [
          "bolo",
          {
            id: "bolo",
            nome: "Bolo",
            itens: [
              { receitaId: "massa", insumoId: null, quantidade: 1, unidade: "UN" },
              { receitaId: null, insumoId: "acucar", quantidade: 100, unidade: "G" },
            ],
          },
        ],
      ]),
      receitas: new Map([
        [
          "massa",
          {
            id: "massa",
            nome: "Massa do bolo",
            rendimentoQtde: 1,
            rendimentoUnidade: "UN",
            perdaPercent: 0,
            modoPreparo: "  Misture tudo e asse.  ",
            tempoPreparoMin: 40,
            itens: [
              { subReceitaId: "cobertura", insumoId: null, quantidade: 1, unidade: "UN", quantidadeEhBruta: true },
              { subReceitaId: null, insumoId: "farinha", quantidade: 500, unidade: "G", quantidadeEhBruta: true },
            ],
          },
        ],
        [
          "cobertura",
          {
            id: "cobertura",
            nome: "Cobertura",
            rendimentoQtde: 1,
            rendimentoUnidade: "UN",
            perdaPercent: 0,
            modoPreparo: "   ",
            tempoPreparoMin: null,
            itens: [{ subReceitaId: null, insumoId: "acucar", quantidade: 50, unidade: "G", quantidadeEhBruta: true }],
          },
        ],
      ]),
      insumos: new Map([
        ["farinha", { id: "farinha", nome: "Farinha", unidadeBase: "G", fatorCorrecao: 1 }],
        ["acucar", { id: "acucar", nome: "Açúcar", unidadeBase: "G", fatorCorrecao: 1 }],
      ]),
    },
    insumos: new Map(),
  }
}

describe("projeção da ficha técnica na produção (#194)", () => {
  it("traz insumos por unidade e preparo das receitas preenchidas, sem duplicar", () => {
    const ficha = projetarFichasTecnicas(planoDeTeste()).bolo

    expect(ficha?.itens).toHaveLength(2)
    expect(ficha?.insumos).toEqual([
      { insumoId: "acucar", nome: "Açúcar", unidade: "G", quantidadePorUnidade: 150 },
      { insumoId: "farinha", nome: "Farinha", unidade: "G", quantidadePorUnidade: 500 },
    ])
    expect(ficha?.preparos).toEqual([
      { receitaId: "massa", nome: "Massa do bolo", modoPreparo: "Misture tudo e asse.", tempoPreparoMin: 40 },
    ])
  })

  it("inclui o preparo de sub-receita preenchido, sem duplicar nem misturar com receita vazia", () => {
    const base = planoDeTeste()
    const receitas = new Map(base.catalogo.receitas)
    receitas.set("cobertura", {
      ...receitas.get("cobertura")!,
      modoPreparo: "  Bata até ficar lisa.  ",
      tempoPreparoMin: 10,
    })
    const ficha = projetarFichasTecnicas({ ...base, catalogo: { ...base.catalogo, receitas } }).bolo

    expect(ficha?.preparos).toEqual([
      { receitaId: "massa", nome: "Massa do bolo", modoPreparo: "Misture tudo e asse.", tempoPreparoMin: 40 },
      { receitaId: "cobertura", nome: "Cobertura", modoPreparo: "Bata até ficar lisa.", tempoPreparoMin: 10 },
    ])
    expect(ficha?.preparos).toHaveLength(2)
  })

  it("não expõe nenhum campo de custo à Cozinha", () => {
    const ficha = projetarFichasTecnicas(planoDeTeste()).bolo
    expect(JSON.stringify(ficha)).not.toMatch(/custo|preco|centavos/i)
  })
})
