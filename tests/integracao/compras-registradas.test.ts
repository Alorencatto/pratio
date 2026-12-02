import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET, POST } from "@/app/api/v1/compras/route"
import { calcularCompraDoInsumo } from "@/lib/domain/lista-compras"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["ESTOQUE"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))
const params = { params: Promise.resolve({}) }

function req(method: string, dados?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL("/api/v1/compras", origem), { method, headers: { Origin: origem }, body: JSON.stringify(dados) })
}

async function cenario() {
  const base = await montarCenarioDeProducao("Compra")
  Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "DONO", modulos: ["ESTOQUE"] })
  return { ...base, db: prismaDoTenant(base.tenant.id), dados: {
    id: randomUUID(), data: "2026-12-01", fornecedorId: null, observacoes: "",
    itens: [
      { insumoId: base.farinhaId, unidadeBase: "G", quantidade: "1000", precoTotalCentavos: 800, atualizaCusto: true },
      { insumoId: base.caixaId, unidadeBase: "UN", quantidade: "20", precoTotalCentavos: 2000, atualizaCusto: false },
    ],
  } }
}

describe("RF-804 compras registradas", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("registra compra, entradas, histórico e recalcula apenas o custo marcado", async () => {
    const { dados, db, farinhaId, caixaId, produtoId } = await cenario()
    const anterior = await db.produto.findFirstOrThrow({ where: { id: produtoId } })
    const respostas = await Promise.all([POST(req("POST", dados), params), POST(req("POST", dados), params)])
    expect(respostas.map((r) => r.status).sort()).toEqual([200, 201])
    const resultado = await respostas.find((r) => r.status === 201)!.json()
    expect(resultado).toMatchObject({ compra: { data: "2026-12-01", totalCentavos: 2800 }, alertas: [{ percentual: 60 }] })
    expect(resultado.produtosImpactados).toHaveLength(1)
    expect((await db.estoqueInsumo.findFirstOrThrow({ where: { insumoId: farinhaId } })).qtdeAtual.toString()).toBe("1000")
    expect((await db.estoqueInsumo.findFirstOrThrow({ where: { insumoId: caixaId } })).qtdeAtual.toString()).toBe("20")
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id, tipo: "ENTRADA" } })).toBe(2)
    expect(await db.insumoPrecoHistorico.count({ where: { origem: "COMPRA", insumoId: farinhaId } })).toBe(1)
    expect(await db.insumoPrecoHistorico.count({ where: { origem: "COMPRA", insumoId: caixaId } })).toBe(0)
    const depois = await db.produto.findFirstOrThrow({ where: { id: produtoId } })
    expect(depois.custoTotalCentavos.gt(anterior.custoTotalCentavos)).toBe(true)
    expect(depois.precoVendaCentavos).toBe(anterior.precoVendaCentavos)
    expect((await POST(req("POST", { ...dados, observacoes: "Outra compra" }), params)).status).toBe(409)
  })

  it("preserva a embalagem de reposição ao registrar uma compra em lote", async () => {
    const { dados, db, farinhaId } = await cenario()
    const item = { ...dados.itens[0], quantidade: "10000", precoTotalCentavos: 10005 }
    const resposta = await POST(req("POST", { ...dados, itens: [item] }), params)
    expect(resposta.status, await resposta.text()).toBe(201)
    const insumo = await db.insumo.findFirstOrThrow({ where: { id: farinhaId } })
    expect(insumo.embalagemQtde.toString()).toBe("1000")
    expect(insumo.embalagemPrecoCentavos).toBe(1001)
    expect(insumo.custoPorUnidadeBaseCentavos.toString()).toBe("1.0005")
    const estoque = await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: farinhaId } })
    expect(estoque.qtdeAtual.toString()).toBe("10000")
    const historico = await db.insumoPrecoHistorico.findFirstOrThrow({ where: { insumoId: farinhaId, origem: "COMPRA" } })
    expect(historico.embalagemQtde.toString()).toBe("1000")
    expect(historico.embalagemPrecoCentavos).toBe(1001)
    expect(calcularCompraDoInsumo("800", { quantidade: insumo.embalagemQtde.toString(), precoCentavos: insumo.embalagemPrecoCentavos }))
      .toMatchObject({ embalagens: 1, custoEstimadoCentavos: 1001 })
  })

  it("reverte a compra inteira quando uma linha é inválida", async () => {
    const { dados, db } = await cenario()
    dados.itens[1].quantidade = "1.5"
    expect((await POST(req("POST", dados), params)).status).toBe(422)
    expect(await db.compra.count()).toBe(0)
    expect(await db.estoqueInsumo.count()).toBe(0)
    expect(await db.movimentacaoEstoque.count()).toBe(0)
    expect(await db.insumoPrecoHistorico.count({ where: { origem: "COMPRA" } })).toBe(0)
  })

  it("isola compras, insumos e fornecedores e bloqueia papéis sem acesso a custos", async () => {
    const { dados, db, tenant } = await cenario()
    expect((await POST(req("POST", dados), params)).status).toBe(201)
    sessao.papel = "COZINHA"
    expect((await GET(req("GET"), params)).status).toBe(403)
    expect((await POST(req("POST", dados), params)).status).toBe(403)
    const outro = await montarCenarioDeProducao("Outro negócio")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id, papel: "GERENTE" })
    expect(await (await GET(req("GET"), params)).json()).toMatchObject({ itens: [] })
    expect((await POST(req("POST", dados), params)).status).toBe(404)
    const fornecedor = await db.fornecedor.create({ data: { tenantId: tenant.id, nome: "Fornecedor" } })
    expect((await POST(req("POST", { ...dados, id: randomUUID(), fornecedorId: fornecedor.id }), params)).status).toBe(404)
  })
})
