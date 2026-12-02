import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as buscarReferencias } from "@/app/api/v1/insumos/referencias/route"
import { PATCH, PUT } from "@/app/api/v1/insumos/[id]/nutricao/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { importarLoteNutricional } from "@/lib/services/plataforma/importacao-nutricional"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { loteNutricionalSintetico } from "@/tests/fixtures/importacao-nutricional"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["NUTRICAO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

function requisicao(method: string, path: string, corpo?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), {
    method,
    headers: { Origin: origem },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })
}

const semParams = { params: Promise.resolve({}) }

describe("API nutricional do insumo (RF-105)", () => {
  let tenantA: string
  let tenantB: string
  let insumoA: string
  let referenciaId: string
  let caloriasId: string

  beforeEach(async () => {
    await limparBanco()
    const a = await criarTenantDeTeste("API A")
    const b = await criarTenantDeTeste("API B")
    tenantA = a.tenant.id
    tenantB = b.tenant.id
    const insumo = await prisma.insumo.create({
      data: {
        tenantId: tenantA,
        nome: "Insumo API",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 100,
        custoPorUnidadeBaseCentavos: 0.1,
      },
    })
    insumoA = insumo.id
    const importado = await importarLoteNutricional(loteNutricionalSintetico, {
      checksumCalculado: loteNutricionalSintetico.fonte.checksum,
    })
    referenciaId = importado.alimentoIds[0] as string
    caloriasId = (await prisma.nutriente.findUniqueOrThrow({ where: { chave: "calorias" } })).id
    Object.assign(sessao, { tenantId: tenantA, userId: a.user.id, papel: "DONO", modulos: ["NUTRICAO"] })
  })

  afterAll(() => prisma.$disconnect())

  it("exige o módulo NUTRICAO, mas permite consulta para membro autenticado", async () => {
    sessao.modulos = []
    expect((await buscarReferencias(requisicao("GET", "/api/v1/insumos/referencias?sintetico=1"), semParams)).status).toBe(403)

    sessao.modulos = ["NUTRICAO"]
    const resposta = await buscarReferencias(requisicao("GET", "/api/v1/insumos/referencias?busca=sintético"), semParams)
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get("Cache-Control")).toBe("private, no-store")
  })

  it("permite vínculo para Dono/Gerente e nunca atravessa tenant", async () => {
    const rota = { params: Promise.resolve({ id: insumoA }) }
    expect((await PUT(requisicao("PUT", `/api/v1/insumos/${insumoA}/nutricao`, { alimentoReferenciaId: referenciaId }), rota)).status).toBe(200)

    Object.assign(sessao, { tenantId: tenantB, papel: "DONO" })
    expect((await PUT(requisicao("PUT", `/api/v1/insumos/${insumoA}/nutricao`, { alimentoReferenciaId: referenciaId }), rota)).status).toBe(404)

    Object.assign(sessao, { tenantId: tenantA, papel: "GERENTE" })
    expect((await PUT(requisicao("PUT", `/api/v1/insumos/${insumoA}/nutricao`, { alimentoReferenciaId: referenciaId }), rota)).status).toBe(200)
  })

  it("grava override auditável, mantém referência global e rejeita tenantId do cliente", async () => {
    const rota = { params: Promise.resolve({ id: insumoA }) }
    const corpo = { nutrientes: [{ nutrienteId: caloriasId, valor: "90", estado: "CONHECIDO", unidade: "KCAL" }] }
    expect((await PATCH(requisicao("PATCH", `/api/v1/insumos/${insumoA}/nutricao`, corpo), rota)).status).toBe(200)

    const override = await prismaDoTenant(tenantA).insumoNutriente.findUnique({
      where: { tenantId_insumoId_nutrienteId: { tenantId: tenantA, insumoId: insumoA, nutrienteId: caloriasId } },
    })
    expect(override).toMatchObject({ estado: "CONHECIDO", origem: "OVERRIDE" })
    expect(override?.valor?.toNumber()).toBe(90)
    expect((await prisma.alimentoReferenciaNutriente.findFirstOrThrow({ where: { alimentoReferenciaId: referenciaId, nutrienteId: caloriasId } })).valor?.toNumber()).toBe(100)

    const comTenantForjado = { ...corpo, tenantId: tenantB }
    expect((await PATCH(requisicao("PATCH", `/api/v1/insumos/${insumoA}/nutricao`, comTenantForjado), rota)).status).toBe(422)
    sessao.papel = "COZINHA"
    expect((await PATCH(requisicao("PATCH", `/api/v1/insumos/${insumoA}/nutricao`, corpo), rota)).status).toBe(403)
  })
})
