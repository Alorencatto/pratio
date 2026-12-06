import { atualizarConfigFinanceira, obterConfigFinanceira } from "@/lib/services/config-financeira"
import { listarFornecedores as consultarFornecedores } from "@/lib/services/fornecedores"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET as listarFornecedores, POST as salvarFornecedor } from "@/app/api/v1/fornecedores/route"
import { POST as criarCusto } from "@/app/api/v1/custos-indiretos/route"
import { DELETE as desativarCusto, PUT as atualizarCusto } from "@/app/api/v1/custos-indiretos/[id]/route"
import { PUT as salvarMedidas } from "@/app/api/v1/insumos/[id]/medidas/route"
import { env } from "@/lib/config/env"
import { hojeNoFuso } from "@/lib/domain/datas"
import { primeiroDiaDoMes } from "@/lib/domain/fechamento"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const contexto = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO" as const, modulos: ["FINANCEIRO"] as string[] }))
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
    expect(await (await listarFornecedores(requisicao("GET"), params)).json()).toEqual({ itens: [], proximoCursor: null })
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

  it("lista fornecedores ativos e inativos somente do tenant informado", async () => {
    const a = await criarTenantDeTeste("Lista fornecedores A")
    const b = await criarTenantDeTeste("Lista fornecedores B")
    await prisma.fornecedor.createMany({
      data: [
        { tenantId: a.tenant.id, nome: "Zeta", telefone: "", observacoes: "", ativo: true },
        { tenantId: a.tenant.id, nome: "Alfa", telefone: "", observacoes: "", ativo: false },
        { tenantId: b.tenant.id, nome: "Outro tenant", telefone: "", observacoes: "", ativo: true },
      ],
    })

    await expect(consultarFornecedores(a.tenant.id, { ativo: "todos", limite: 50 })).resolves.toMatchObject({
      itens: [
        { nome: "Alfa", ativo: false },
        { nome: "Zeta", ativo: true },
      ],
      proximoCursor: null,
    })
  })

  it("filtra por nome e situação e pagina por cursor", async () => {
    const { tenant } = await criarTenantDeTeste("Paginação fornecedores")
    await prisma.fornecedor.createMany({
      data: [
        { tenantId: tenant.id, nome: "Alfa", telefone: "", observacoes: "", ativo: true },
        { tenantId: tenant.id, nome: "Beta", telefone: "", observacoes: "", ativo: true },
        { tenantId: tenant.id, nome: "Alfa inativo", telefone: "", observacoes: "", ativo: false },
      ],
    })

    const primeira = await consultarFornecedores(tenant.id, { busca: "a", ativo: "true", limite: 1 })
    expect(primeira.itens).toMatchObject([{ nome: "Alfa", ativo: true }])
    expect(primeira.proximoCursor).toBeTruthy()

    const segunda = await consultarFornecedores(tenant.id, { busca: "a", ativo: "true", limite: 1, cursor: primeira.proximoCursor ?? undefined })
    expect(segunda.itens).toMatchObject([{ nome: "Beta", ativo: true }])
    expect(segunda.proximoCursor).toBeNull()

    const inativos = await consultarFornecedores(tenant.id, { busca: "alfa", ativo: "false", limite: 50 })
    expect(inativos.itens).toMatchObject([{ nome: "Alfa inativo", ativo: false }])
  })

  it("rateia custos somente no tenant, preserva preço praticado e remove rateio ao desativar", async () => {
    const a = await montarCenarioDeProducao("A")
    const b = await montarCenarioDeProducao("B")
    Object.assign(contexto, { tenantId: a.tenant.id, userId: a.user.id })
    const vigenteDesde = primeiroDiaDoMes(hojeNoFuso("America/Sao_Paulo"))
    const dados = {
      nome: "Gás",
      categoria: "GAS",
      valorMensalCentavos: 12000,
      vigenteDesde,
      ativo: true,
    }
    const alvo = { params: Promise.resolve({ id: "" }) }
    const db = prismaDoTenant(a.tenant.id)
    const antes = await db.produto.findFirstOrThrow()
    const resposta = await criarCusto(requisicao("POST", dados), params)
    expect(resposta.ok).toBe(true)
    const { id } = await resposta.json()
    alvo.params = Promise.resolve({ id })
    const atualizado = await db.produto.findFirstOrThrow()
    const config = await db.configFinanceira.findFirstOrThrow()
    expect(atualizado.custoIndiretoCentavos.toNumber()).toBeCloseTo(12000 / config.volumeMensalEstimado)
    expect(atualizado.precoVendaCentavos).toBe(antes.precoVendaCentavos)
    const financeiro = await obterConfigFinanceira(a.tenant.id)
    await atualizarConfigFinanceira(a.tenant.id, a.user.id, { ...financeiro, volumeMensalEstimado: 200 })
    expect((await db.produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(60)
    Object.assign(contexto, { tenantId: b.tenant.id, userId: b.user.id })
    expect((await atualizarCusto(requisicao("PUT", { nome: "Gás", categoria: "GAS", ativo: true }), alvo)).status).toBe(404)
    expect((await prismaDoTenant(b.tenant.id).produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(0)
    Object.assign(contexto, { tenantId: a.tenant.id, userId: a.user.id })
    expect((await desativarCusto(requisicao("DELETE"), alvo)).ok).toBe(true)
    expect((await db.produto.findFirstOrThrow()).custoIndiretoCentavos.toNumber()).toBe(0)
  })
})
