import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET, POST } from "@/app/api/v1/compras/route"
import { GET as detalhe } from "@/app/api/v1/compras/[id]/route"
import { POST as receber } from "@/app/api/v1/compras/[id]/recebimento/route"
import { POST as cancelar } from "@/app/api/v1/compras/[id]/cancelamento/route"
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

function compraParams(id: string) {
  return { params: Promise.resolve({ id }) }
}

function conferir(insumos: { insumoId: string; quantidade: string; precoTotalCentavos: number; validade?: string; codigoLote?: string }[]) {
  return { itens: insumos.map((insumo) => ({
    insumoId: insumo.insumoId, quantidadeRecebida: insumo.quantidade,
    precoRecebidoCentavos: insumo.precoTotalCentavos, motivoDivergencia: "",
    validade: insumo.validade, codigoLote: insumo.codigoLote,
  })) }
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
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id } })).toBe(0)
    expect(await db.insumoPrecoHistorico.count({ where: { origem: "COMPRA" } })).toBe(0)
    const conferencia = conferir(dados.itens)
    const recebimentos = await Promise.all([
      receber(req("POST", conferencia), compraParams(dados.id)), receber(req("POST", conferencia), compraParams(dados.id)),
    ])
    const resultados = await Promise.all(recebimentos.map((resposta) => resposta.json()))
    expect(resultados.map((resultado) => resultado.repetida).sort()).toEqual([false, true])
    const resultado = resultados.find((r) => !r.repetida)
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

  it("grava o lote da compra e rejeita reenvio da mesma chave com outra validade", async () => {
    const { dados, db, farinhaId } = await cenario()
    await db.insumo.update({ where: { id: farinhaId }, data: { exigeValidade: true } })
    expect((await POST(req("POST", dados), params)).status).toBe(201)
    expect((await receber(req("POST", conferir(dados.itens)), compraParams(dados.id))).status).toBe(409)
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id } })).toBe(0)
    const item = { ...dados.itens[0], validade: "2026-12-09", codigoLote: "FAR-1" }
    const compra = { ...dados, id: randomUUID(), itens: [item] }
    expect((await POST(req("POST", compra), params)).status).toBe(201)
    expect((await POST(req("POST", compra), params)).status).toBe(200)
    expect((await POST(req("POST", { ...compra, itens: [{ ...item, validade: "2026-12-10" }] }), params)).status).toBe(409)
    expect((await receber(req("POST", conferir(compra.itens)), compraParams(compra.id))).status).toBe(200)
    const lotes = await db.loteEstoque.findMany({ where: { insumoId: farinhaId } })
    expect(lotes).toMatchObject([{ codigo: "FAR-1", compraItemId: expect.any(String) }])
    expect(lotes[0]?.quantidade.toNumber()).toBe(1000)
  })

  it("preserva a embalagem de reposição ao registrar uma compra em lote", async () => {
    const { dados, db, farinhaId } = await cenario()
    const item = { ...dados.itens[0], quantidade: "10000", precoTotalCentavos: 10005 }
    const resposta = await POST(req("POST", { ...dados, itens: [item] }), params)
    expect(resposta.status, await resposta.text()).toBe(201)
    expect((await receber(req("POST", conferir([item])), compraParams(dados.id))).status).toBe(200)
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

  it("confirma divergências e lança estoque e custo apenas do recebido", async () => {
    const { dados, db, farinhaId, caixaId } = await cenario()
    expect((await POST(req("POST", dados), params)).status).toBe(201)
    const conferencia = conferir(dados.itens)
    Object.assign(conferencia.itens[0], { quantidadeRecebida: "500", precoRecebidoCentavos: 450, motivoDivergencia: "Entrega menor" })
    Object.assign(conferencia.itens[1], { quantidadeRecebida: "0", precoRecebidoCentavos: 0, motivoDivergencia: "Faltou" })
    const resposta = await receber(req("POST", conferencia), compraParams(dados.id))
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toMatchObject({ compra: { status: "DIVERGENTE", totalCentavos: 2800, totalRecebidoCentavos: 450 }, alertas: [{ percentual: 80 }] })
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id } })).toBe(1)
    expect(await db.estoqueInsumo.findFirst({ where: { insumoId: caixaId } })).toBeNull()
    expect((await db.loteEstoque.findFirstOrThrow({ where: { insumoId: farinhaId } })).quantidade.toString()).toBe("500")
    expect((await db.insumo.findFirstOrThrow({ where: { id: farinhaId } })).embalagemPrecoCentavos).toBe(900)
    conferencia.itens[0].motivoDivergencia = "Novo motivo"
    expect((await receber(req("POST", conferencia), compraParams(dados.id))).status).toBe(409)
  })

  it("cancela uma compra sem movimentar o estoque", async () => {
    const { dados, db } = await cenario()
    expect((await POST(req("POST", dados), params)).status).toBe(201)
    expect((await cancelar(req("POST"), compraParams(dados.id))).status).toBe(200)
    expect((await receber(req("POST", conferir(dados.itens)), compraParams(dados.id))).status).toBe(409)
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id } })).toBe(0)
  })

  it("lança uma compra pela quantidade de embalagens do snapshot da lista", async () => {
    const { db, tenant, farinhaId, dados } = await cenario()
    const data = new Date(Date.UTC(2026, 11, 1))
    const lista = await db.listaCompras.create({ data: { tenantId: tenant.id, titulo: "Lista", periodoDe: data, periodoAte: data } })
    const item = await db.listaComprasItem.create({ data: {
      tenantId: tenant.id, listaId: lista.id, insumoId: farinhaId, unidade: "G", nomeSnapshot: "Farinha",
      qtdeNecessaria: 600, qtdeComprar: 600, embalagemQtdeSnapshot: 500,
      embalagemPrecoCentavosSnapshot: 375, embalagensComprar: 2, custoEstimadoCentavos: 750,
    } })
    const resposta = await POST(req("POST", { id: dados.id, data: dados.data, listaComprasId: lista.id, itensDaLista: [item.id] }), params)
    expect(resposta.status).toBe(201)
    expect(await resposta.json()).toMatchObject({ compra: {
      status: "LANCADA", listaComprasId: lista.id, itens: [{ quantidade: "1000", precoTotalCentavos: 750 }],
    } })
    expect(await db.movimentacaoEstoque.count({ where: { compraId: dados.id } })).toBe(0)
    expect((await db.listaComprasItem.findFirstOrThrow({ where: { id: item.id } })).comprado).toBe(false)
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
    expect((await detalhe(req("GET"), compraParams(dados.id))).status).toBe(404)
    expect((await cancelar(req("POST"), compraParams(dados.id))).status).toBe(404)
    expect((await receber(req("POST", conferir(dados.itens)), compraParams(dados.id))).status).toBe(404)
    expect((await POST(req("POST", dados), params)).status).toBe(404)
    const fornecedor = await db.fornecedor.create({ data: { tenantId: tenant.id, nome: "Fornecedor" } })
    expect((await POST(req("POST", { ...dados, id: randomUUID(), fornecedorId: fornecedor.id }), params)).status).toBe(404)
  })
})
