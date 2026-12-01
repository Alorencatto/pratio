import { atualizarConfigFinanceira, obterConfigFinanceira } from "@/lib/services/config-financeira"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET as listarFornecedores, POST as salvarFornecedor } from "@/app/api/v1/fornecedores/route"
import { POST as salvarCusto } from "@/app/api/v1/custos-indiretos/route"
import { PUT as salvarMedidas } from "@/app/api/v1/insumos/[id]/medidas/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const contexto = vi.hoisted(() => ({ tenantId: "", userId: "" }))
vi.mock("@/lib/tenant/guards", () => ({ exigirContextoDoTenantNaApi: async () => contexto }))

function requisicao(method: string, dados?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(origem, { method, headers: { Origin: origem }, body: JSON.stringify(dados) })
}
const params = { params: Promise.resolve({}) }

describe("RF-109, RF-207 e D12", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("isola fornecedores e vínculos e grava medidas no próprio insumo", async () => {
    const a = await montarCenarioDeProducao("A")
    const b = await criarTenantDeTeste("B")
    Object.assign(contexto, { tenantId: b.tenant.id, userId: b.user.id })
    const dados = { nome: "Mercado", telefone: "", observacoes: "", ativo: true }
    const criado = await salvarFornecedor(requisicao("POST", dados), params)
    expect(criado.ok).toBe(true)
    const fornecedor = await criado.json()
    Object.assign(contexto, { tenantId: a.tenant.id, userId: a.user.id })
    expect(await (await listarFornecedores(requisicao("GET"), params)).json()).toEqual([])
    expect((await salvarFornecedor(requisicao("POST", { ...dados, id: fornecedor.id }), params)).status).toBe(404)
    const alvo = { params: Promise.resolve({ id: a.farinhaId }) }
    const medidas = { unidadeBase: "G", xicaraNaBase: "120.5", colherNaBase: "8" }
    expect((await salvarMedidas(requisicao("PUT", { ...medidas, fornecedorPadraoId: fornecedor.id }), alvo)).status).toBe(404)
    const fornecedorLocal = await (await salvarFornecedor(requisicao("POST", dados), params)).json()
    expect((await salvarMedidas(requisicao("PUT", { ...medidas, fornecedorPadraoId: fornecedorLocal.id }), alvo)).ok).toBe(true)
    const insumo = await prismaDoTenant(a.tenant.id).insumo.findFirstOrThrow({ where: { id: a.farinhaId } })
    expect(insumo.fornecedorPadraoId).toBe(fornecedorLocal.id)
    expect(insumo.xicaraNaBase?.toNumber()).toBe(120.5)
  })

  it("rateia custos somente no tenant, preserva preço praticado e remove rateio ao desativar", async () => {
    const a = await montarCenarioDeProducao("A")
    const b = await montarCenarioDeProducao("B")
    Object.assign(contexto, { tenantId: a.tenant.id, userId: a.user.id })
    const dados = { nome: "Gás", tipo: "ENERGIA_GAS", valorMensalCentavos: 12000, ativo: true }
    const db = prismaDoTenant(a.tenant.id)
    const antes = await db.produto.findFirstOrThrow()
    const resposta = await salvarCusto(requisicao("POST", dados), params)
    expect(resposta.ok).toBe(true)
    const { id } = await resposta.json()
    const atualizado = await db.produto.findFirstOrThrow()
    const config = await db.configFinanceira.findFirstOrThrow()
    expect(atualizado.custoIndiretoCentavos.toNumber()).toBeCloseTo(12000 / config.volumeMensalEstimado)
    expect(atualizado.precoVendaCentavos).toBe(antes.precoVendaCentavos)
    const financeiro = await obterConfigFinanceira(a.tenant.id)
    await atualizarConfigFinanceira(a.tenant.id, a.user.id, { ...financeiro, volumeMensalEstimado: 200 })
    expect((await db.produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(60)
    Object.assign(contexto, { tenantId: b.tenant.id, userId: b.user.id })
    expect((await salvarCusto(requisicao("POST", { ...dados, id }), params)).status).toBe(404)
    expect((await prismaDoTenant(b.tenant.id).produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(0)
    Object.assign(contexto, { tenantId: a.tenant.id, userId: a.user.id })
    expect((await salvarCusto(requisicao("POST", { ...dados, id, ativo: false }), params)).ok).toBe(true)
    expect((await db.produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(0)
  })
})
