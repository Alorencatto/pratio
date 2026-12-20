import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET, PATCH } from "@/app/api/v1/estoque/produtos/route"
import { GET as historico, POST } from "@/app/api/v1/estoque/produtos/movimentacoes/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { cancelarPedido, transicionarStatus } from "@/lib/services/pedidos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "COZINHA", modulos: ["ESTOQUE"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const rota = "/api/v1/estoque/produtos"
const params = { params: Promise.resolve({}) }

function req(method: string, path = rota, dados?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem }, body: JSON.stringify(dados) })
}

function movimentar(produtoId: string, tipo: string, quantidade: string) {
  return POST(req("POST", `${rota}/movimentacoes`, {
    produtoId,
    tipo,
    quantidade,
    motivo: "Contagem física",
    ...(tipo === "PERDA" ? { motivoPadrao: "OUTRO" } : {}),
  }), params)
}

async function cenario() {
  const base = await montarCenarioDeProducao("Estoque de produtos")
  const db = prismaDoTenant(base.tenant.id)
  await db.tenantModulo.upsert({
    where: { tenantId_modulo: { tenantId: base.tenant.id, modulo: "ESTOQUE" } },
    create: { tenantId: base.tenant.id, modulo: "ESTOQUE" }, update: { ativo: true },
  })
  Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "COZINHA", modulos: ["ESTOQUE"] })
  return { ...base, db }
}

describe("RF-805 estoque de produtos prontos", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("ativa controle por produto, bloqueia saídas concorrentes e isola as rotas", async () => {
    const { produtoId, db } = await cenario()
    expect((await movimentar(produtoId, "ENTRADA", "2.5")).status).toBe(422)
    expect((await movimentar(produtoId, "AJUSTE", "5")).status).toBe(201)
    expect((await PATCH(req("PATCH", rota, { produtoId, minimo: "4" }), params)).status).toBe(200)
    const respostas = await Promise.all([movimentar(produtoId, "SAIDA", "3"), movimentar(produtoId, "SAIDA", "3")])
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409])
    expect(await (await GET(req("GET"), params)).json()).toMatchObject({
      itens: [{ id: produtoId, saldo: "2", minimo: "4", abaixoDoMinimo: true, controlado: true }],
    })
    expect(await db.movimentacaoEstoque.count({ where: { produtoId } })).toBe(2)
    const outro = await criarTenantDeTeste("Outro negócio")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id })
    expect(await (await GET(req("GET"), params)).json()).toMatchObject({ itens: [] })
    expect((await PATCH(req("PATCH", rota, { produtoId, minimo: "1" }), params)).status).toBe(404)
    expect((await movimentar(produtoId, "ENTRADA", "1")).status).toBe(404)
    expect((await historico(req("GET", `${rota}/movimentacoes?produtoId=${produtoId}`), params)).status).toBe(404)
    sessao.papel = "ATENDENTE"
    expect((await GET(req("GET"), params)).status).toBe(403)
    sessao.papel = "COZINHA"
    sessao.modulos = []
    expect((await GET(req("GET"), params)).status).toBe(403)
  })

  it("exige motivo padronizado na perda e Cozinha registra sem custos", async () => {
    const { produtoId, db } = await cenario()
    expect((await movimentar(produtoId, "AJUSTE", "5")).status).toBe(201)
    const semMotivo = await POST(req("POST", `${rota}/movimentacoes`, {
      produtoId, tipo: "PERDA", quantidade: "1", motivo: "Descarte",
    }), params)
    expect(semMotivo.status).toBe(422)
    const resposta = await movimentar(produtoId, "PERDA", "2")
    expect(resposta.status).toBe(201)
    const corpo = await resposta.json()
    expect(Object.keys(corpo)).toEqual(["saldoAtual"])
    expect(JSON.stringify(corpo)).not.toMatch(/custo|preco|valor/i)
    expect(await db.movimentacaoEstoque.findFirstOrThrow({ where: { produtoId, tipo: "PERDA" } }))
      .toMatchObject({ motivoPadrao: "OUTRO" })
    const pagina = await (await historico(req("GET", `${rota}/movimentacoes?produtoId=${produtoId}`), params)).json()
    expect(pagina.itens.find((item: { tipo: string }) => item.tipo === "PERDA")).toMatchObject({
      motivo: "Contagem física",
      motivoPadrao: "OUTRO",
    })
  })

  it("filtra a busca do autocomplete por nome do produto", async () => {
    const { produtoId } = await cenario()
    const lista = await (await GET(req("GET", `${rota}?busca=${encodeURIComponent("Pão")}`), params)).json()
    expect(lista.itens).toMatchObject([{ id: produtoId, nome: "Pão" }])
  })

  it("baixa ao ficar pronto e repõe uma única vez no retrocesso e no cancelamento", async () => {
    const { pedido, tenant, ator, produtoId, db } = await cenario()
    const { id } = await pedido(1, 3, "EM_PRODUCAO")
    const saldo = async () => (await db.estoqueProduto.findUniqueOrThrow({ where: { produtoId } })).qtdeAtual
    await movimentar(produtoId, "ENTRADA", "2")
    const pronto = () => transicionarStatus(tenant.id, ator, id, "PRONTO")
    await expect(pronto()).rejects.toMatchObject({ code: "SALDO_PRODUTO_INSUFICIENTE" })
    expect((await db.pedido.findUniqueOrThrow({ where: { id } })).status).toBe("EM_PRODUCAO")
    await movimentar(produtoId, "ENTRADA", "4")
    await pronto()
    expect(await saldo()).toBe(3)
    await transicionarStatus(tenant.id, ator, id, "EM_PRODUCAO")
    expect(await saldo()).toBe(6)
    await pronto()
    await cancelarPedido(tenant.id, ator, id, "Cliente desistiu")
    expect(await saldo()).toBe(6)
    expect(await db.movimentacaoEstoque.count({ where: { pedidoId: id } })).toBe(8)
  })

  it("bloqueia lotes vencidos, usa a validade primeiro e estorna nos lotes originais", async () => {
    const { pedido, tenant, ator, produtoId, db } = await cenario()
    const { id } = await pedido(1, 3, "EM_PRODUCAO")
    const entrada = (codigoLote: string, quantidade: string, validade?: string) => POST(
      req("POST", `${rota}/movimentacoes`, { produtoId, tipo: "ENTRADA", quantidade, motivo: "Recebimento", validade, codigoLote }), params,
    )
    expect((await entrada("vencido", "10", "2000-01-01")).status).toBe(201)
    expect((await entrada("sem-data", "2")).status).toBe(201)
    const pronto = () => transicionarStatus(tenant.id, ator, id, "PRONTO")
    await expect(pronto()).rejects.toMatchObject({ code: "SALDO_PRODUTO_INSUFICIENTE" })
    expect((await entrada("vigente", "2", "2099-12-31")).status).toBe(201)
    const lotes = async () => Object.fromEntries((await db.loteEstoque.findMany({ where: { produtoId } }))
      .map((lote) => [lote.codigo, lote.quantidade.toNumber()]))
    await pronto()
    expect(await lotes()).toEqual({ vencido: 10, vigente: 0, "sem-data": 1 })
    await transicionarStatus(tenant.id, ator, id, "EM_PRODUCAO")
    expect(await lotes()).toEqual({ vencido: 10, vigente: 2, "sem-data": 2 })
    expect((await db.estoqueProduto.findUniqueOrThrow({ where: { produtoId } })).qtdeAtual).toBe(14)
  })

  it("repõe uma baixa histórica sem lote em um lote sem validade", async () => {
    const { pedido, tenant, ator, produtoId, db } = await cenario()
    const { id } = await pedido(1, 3, "EM_PRODUCAO")
    await movimentar(produtoId, "ENTRADA", "3")
    await transicionarStatus(tenant.id, ator, id, "PRONTO")
    await db.loteEstoque.deleteMany({ where: { produtoId } })
    await transicionarStatus(tenant.id, ator, id, "EM_PRODUCAO")
    expect((await POST(req("POST", `${rota}/movimentacoes`, {
      produtoId, tipo: "ENTRADA", quantidade: "3", validade: "2099-12-31", motivo: "Lote vigente",
    }), params)).status).toBe(201)
    await transicionarStatus(tenant.id, ator, id, "PRONTO")
    await cancelarPedido(tenant.id, ator, id, "Estorno após nova baixa")
    expect(await db.loteEstoque.findFirstOrThrow({ where: { produtoId, validade: null } })).toMatchObject({ validade: null })
    expect((await db.loteEstoque.aggregate({ where: { produtoId }, _sum: { quantidade: true } }))._sum.quantidade?.toNumber()).toBe(6)
  })

  it("permite apenas uma baixa quando dois pedidos disputam as mesmas unidades", async () => {
    const { pedido, tenant, ator, produtoId, db } = await cenario()
    const primeiro = await pedido(1, 3, "EM_PRODUCAO")
    const segundo = await pedido(1, 3, "EM_PRODUCAO")
    await movimentar(produtoId, "ENTRADA", "3")

    const resultados = await Promise.allSettled([primeiro, segundo].map(({ id }) =>
      transicionarStatus(tenant.id, ator, id, "PRONTO"),
    ))
    expect(resultados.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"])
    expect(await db.pedido.count({ where: { status: "PRONTO" } })).toBe(1)
    expect(await db.movimentacaoEstoque.count({ where: { tipo: "SAIDA" } })).toBe(1)
    expect((await db.estoqueProduto.findUniqueOrThrow({ where: { produtoId } })).qtdeAtual).toBe(0)
  })

  it("mantém o fluxo de pedidos sob encomenda sem controle de estoque", async () => {
    const { pedido, tenant, ator, db } = await cenario()
    const { id } = await pedido(1, 3, "EM_PRODUCAO")
    await transicionarStatus(tenant.id, ator, id, "PRONTO")
    expect(await db.movimentacaoEstoque.count({ where: { pedidoId: id } })).toBe(0)
  })
})
