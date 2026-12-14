import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { PATCH as PATCH_INSUMO } from "@/app/api/v1/insumos/[id]/alergenicos/route"
import { GET, PATCH, POST } from "@/app/api/v1/produtos/[id]/alergenicos/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { listarInsumos } from "@/lib/services/insumos"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["NUTRICAO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

function requisicao(method: string, path: string, corpo?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem, "Content-Type": "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) })
}

describe("API de ingredientes e alergênicos (RF-212)", () => {
  let tenantA: string
  let tenantB: string
  let insumoA: string
  let produtoA: string
  beforeEach(async () => {
    await limparBanco()
    const a = await criarTenantDeTeste("Alergênicos A")
    const b = await criarTenantDeTeste("Alergênicos B")
    tenantA = a.tenant.id
    tenantB = b.tenant.id
    const insumo = await prisma.insumo.create({ data: { tenantId: tenantA, nome: "Farinha", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1 } })
    const produto = await prisma.produto.create({ data: { tenantId: tenantA, nome: "Bolo", precoVendaCentavos: 1000 } })
    await prisma.produtoItem.create({ data: { tenantId: tenantA, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    insumoA = insumo.id
    produtoA = produto.id
    Object.assign(sessao, { tenantId: tenantA, userId: a.user.id, papel: "DONO", modulos: ["NUTRICAO"] })
  })
  afterAll(() => prisma.$disconnect())

  it("deriva, revisa manualmente e torna a revisão pendente após mudança da fonte", async () => {
    const insumoParams = { params: Promise.resolve({ id: insumoA }) }
    expect((await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [{ chave: "TRIGO", estado: "CONTEM" }] }), insumoParams)).status).toBe(200)
    const produtoParams = { params: Promise.resolve({ id: produtoA }) }
    const derivado = await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/alergenicos`), produtoParams)
    expect((await derivado.json()).estado).toBe("PENDENTE")
    expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/alergenicos`), produtoParams)).status).toBe(200)

    const revisao = await PATCH(requisicao("PATCH", `/api/v1/produtos/${produtoA}/alergenicos`, { ingredientes: ["Farinha de trigo"], alergenicos: [{ chave: "TRIGO", estado: "NAO_CONTEM" }] }), produtoParams)
    expect((await revisao.json()).estado).toBe("REVISADO")
    expect((await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [{ chave: "TRIGO", estado: "PODE_CONTER" }] }), insumoParams)).status).toBe(200)
    await expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/alergenicos`), produtoParams)).json()).resolves.toMatchObject({ estado: "PENDENTE" })
  })

  it("não trata embalagem como ingrediente do rótulo e ordena pelo que tem mais", async () => {
    const embalagem = await prisma.insumo.create({
      data: {
        tenantId: tenantA,
        nome: "Caixa de bolo",
        tipo: "EMBALAGEM",
        unidadeBase: "UN",
        embalagemQtde: 1,
        embalagemPrecoCentavos: 250,
        custoPorUnidadeBaseCentavos: 250,
      },
    })
    const acucar = await prisma.insumo.create({
      data: {
        tenantId: tenantA,
        nome: "Açúcar",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 500,
        custoPorUnidadeBaseCentavos: 0.5,
      },
    })
    await prisma.produtoItem.create({ data: { tenantId: tenantA, produtoId: produtoA, insumoId: embalagem.id, quantidade: 1, unidade: "UN" } })
    await prisma.produtoItem.create({ data: { tenantId: tenantA, produtoId: produtoA, insumoId: acucar.id, quantidade: 250, unidade: "G" } })

    const derivado = await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/alergenicos`), { params: Promise.resolve({ id: produtoA }) })
    const corpo = await derivado.json()
    expect(corpo.ingredientes).toEqual(["Açúcar", "Farinha"])
    expect(corpo.ingredientes).not.toContain("Caixa de bolo")
  })

  it("mantém a revisão quando a declaração muda sem alterar o conjunto derivado", async () => {
    const insumoParams = { params: Promise.resolve({ id: insumoA }) }
    const produtoParams = { params: Promise.resolve({ id: produtoA }) }
    await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [{ chave: "TRIGO", estado: "CONTEM" }] }), insumoParams)
    await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/alergenicos`), produtoParams)
    await PATCH(requisicao("PATCH", `/api/v1/produtos/${produtoA}/alergenicos`, { ingredientes: ["Farinha"], alergenicos: [{ chave: "TRIGO", estado: "CONTEM" }] }), produtoParams)
    // Re-salvar a mesma declaração não muda o derivado: continua REVISADO (não só "marcar pendente").
    await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [{ chave: "TRIGO", estado: "CONTEM" }] }), insumoParams)
    await expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/alergenicos`), produtoParams)).json()).resolves.toMatchObject({ estado: "REVISADO" })
  })

  it("sinaliza insumo sem declaração como não informado na listagem", async () => {
    const antes = await listarInsumos(tenantA, { ativo: "true", limite: 50 }, false)
    expect(antes.itens.find((item) => item.id === insumoA)?.alergenicosInformados).toBe(false)
    await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [{ chave: "LEITE", estado: "CONTEM" }] }), { params: Promise.resolve({ id: insumoA }) })
    const depois = await listarInsumos(tenantA, { ativo: "true", limite: 50 }, false)
    expect(depois.itens.find((item) => item.id === insumoA)?.alergenicosInformados).toBe(true)
  })

  it("isola tenant e bloqueia mutação para papel sem edição", async () => {
    const params = { params: Promise.resolve({ id: insumoA }) }
    sessao.tenantId = tenantB
    expect((await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [] }), params)).status).toBe(404)
    sessao.tenantId = tenantA
    sessao.papel = "COZINHA"
    expect((await PATCH_INSUMO(requisicao("PATCH", `/api/v1/insumos/${insumoA}/alergenicos`, { alergenicos: [] }), params)).status).toBe(403)
  })
})
