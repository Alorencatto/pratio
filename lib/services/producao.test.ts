import { describe, expect, it, vi } from "vitest"
import { projetarNecessidades, type PlanoCalculado } from "@/lib/services/producao"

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
