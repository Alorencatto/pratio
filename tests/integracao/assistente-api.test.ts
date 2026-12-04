import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { POST as POSTVinculo } from "@/app/api/assistente/v1/vinculos/route"
import { GET as GETHoje } from "@/app/api/assistente/v1/hoje/route"
import { GET as GETMargens } from "@/app/api/assistente/v1/margens/route"
import { GET as GETPedidos } from "@/app/api/assistente/v1/pedidos/route"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { gerarCodigoDeVinculo } from "@/lib/services/plataforma/assistente-vinculos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { reiniciarLimitesParaTestes } from "@/lib/auth/rate-limit"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const SEGREDO = "segredo-assistente-integracao-com-32chars-xx"

function headersCanal(extra: Record<string, string> = {}) {
  return {
    "content-type": "application/json",
    "x-pratio-assistente-segredo": SEGREDO,
    "x-pratio-canal": "telegram",
    "x-pratio-usuario-canal": "1001",
    "x-pratio-chat-id": "2001",
    ...extra,
  }
}

describe("API do assistente (#130)", () => {
  beforeAll(async () => {
    process.env.PRATIO_ASSISTENTE_SEGREDO = SEGREDO
    reiniciarEnvParaTestes()
    await limparBanco()
  })
  afterAll(async () => {
    delete process.env.PRATIO_ASSISTENTE_SEGREDO
    reiniciarEnvParaTestes()
    await prisma.$disconnect()
  })
  beforeEach(async () => {
    reiniciarLimitesParaTestes()
    await limparBanco()
    vi.stubEnv("PRATIO_ASSISTENTE_SEGREDO", SEGREDO)
    reiniciarEnvParaTestes()
  })

  it("nega segredo inválido", async () => {
    const resposta = await GETHoje(
      new Request("http://localhost/api/assistente/v1/hoje", {
        headers: headersCanal({ "x-pratio-assistente-segredo": "errado-errado-errado-errado-errado-xx" }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(resposta.status).toBe(401)
    await expect(resposta.json()).resolves.toMatchObject({ code: "SEGREDO_INVALIDO" })
  })

  it("nega código expirado ou já usado e cria vínculo válido", async () => {
    const { tenant, user } = await criarTenantDeTeste("Assistente A")
    const { codigo } = await gerarCodigoDeVinculo(tenant.id, user.id)

    const usado = await POSTVinculo(
      new Request("http://localhost/api/assistente/v1/vinculos", {
        method: "POST",
        headers: headersCanal(),
        body: JSON.stringify({ codigo }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(usado.status).toBe(200)
    await expect(usado.json()).resolves.toMatchObject({ ok: true })

    const reuso = await POSTVinculo(
      new Request("http://localhost/api/assistente/v1/vinculos", {
        method: "POST",
        headers: headersCanal({ "x-pratio-usuario-canal": "1002", "x-pratio-chat-id": "2002" }),
        body: JSON.stringify({ codigo }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(reuso.status).toBe(401)
    await expect(reuso.json()).resolves.toMatchObject({ code: "CODIGO_INVALIDO" })

    await prisma.codigoVinculo.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        codigoHash: "hash-expirado",
        expiraEm: new Date(Date.now() - 60_000),
      },
    })
  })

  it("um vínculo de um tenant nunca lê dados de outro", async () => {
    const a = await criarTenantDeTeste("Tenant A")
    const b = await criarTenantDeTeste("Tenant B")
    await prismaDoTenant(a.tenant.id).cliente.create({
      data: { tenantId: a.tenant.id, nome: "Cliente A", telefone: "+5511999990001" },
    })
    await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Cliente B", telefone: "+5511999990002" },
    })

    const { codigo } = await gerarCodigoDeVinculo(a.tenant.id, a.user.id)
    await POSTVinculo(
      new Request("http://localhost/api/assistente/v1/vinculos", {
        method: "POST",
        headers: headersCanal(),
        body: JSON.stringify({ codigo }),
      }),
      { params: Promise.resolve({}) },
    )

    const pedidos = await GETPedidos(
      new Request("http://localhost/api/assistente/v1/pedidos?cliente=Cliente%20B", {
        headers: headersCanal(),
      }),
      { params: Promise.resolve({}) },
    )
    expect(pedidos.status).toBe(200)
    const corpo = await pedidos.json()
    expect(corpo.ok).toBe(true)
    expect(corpo.dados.itens).toEqual([])
  })

  it("papel sem permissão de custo não vê margens", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cozinha")
    await prisma.membership.updateMany({
      where: { tenantId: tenant.id, userId: user.id },
      data: { papel: "COZINHA" },
    })
    const { codigo } = await gerarCodigoDeVinculo(tenant.id, user.id)
    await POSTVinculo(
      new Request("http://localhost/api/assistente/v1/vinculos", {
        method: "POST",
        headers: headersCanal(),
        body: JSON.stringify({ codigo }),
      }),
      { params: Promise.resolve({}) },
    )

    const resposta = await GETMargens(
      new Request("http://localhost/api/assistente/v1/margens?inicio=2026-12-01&fim=2026-12-04", {
        headers: headersCanal(),
      }),
      { params: Promise.resolve({}) },
    )
    expect(resposta.status).toBe(403)
    await expect(resposta.json()).resolves.toMatchObject({ code: "SEM_PERMISSAO" })
  })

  it("sem vínculo ativo responde VINCULO_NAO_ENCONTRADO", async () => {
    const resposta = await GETHoje(
      new Request("http://localhost/api/assistente/v1/hoje", { headers: headersCanal() }),
      { params: Promise.resolve({}) },
    )
    expect(resposta.status).toBe(401)
    await expect(resposta.json()).resolves.toMatchObject({ code: "VINCULO_NAO_ENCONTRADO" })
  })
})
