import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { POST as POSTCota } from "@/app/api/assistente/v1/cota/route"
import { reiniciarLimitesParaTestes } from "@/lib/auth/rate-limit"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import {
  concederCreditosExtrasAssistente,
  consultarCotaDoAssistente,
  consumirCotaDoAssistente,
} from "@/lib/services/assistente/cota"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const SEGREDO = "segredo-assistente-creditos-32chars-xxxx"

function headersCanal(usuarioCanal: string, extra: Record<string, string> = {}) {
  return {
    "content-type": "application/json",
    "x-pratio-assistente-segredo": SEGREDO,
    "x-pratio-canal": "telegram",
    "x-pratio-usuario-canal": usuarioCanal,
    "x-pratio-chat-id": usuarioCanal,
    ...extra,
  }
}

async function prepararTenantComPlano(nome: string, limiteCreditos: number | null, usuarioCanal = "1801") {
  const { tenant, user } = await criarTenantDeTeste(nome)
  const plano = await prisma.planoSaas.create({
    data: {
      codigo: `creditos-${tenant.id.slice(-8)}`,
      nome: "Plano teste",
      precoMensalCentavos: 0,
      limiteCreditosAssistenteMes: limiteCreditos,
      modulosIncluidos: [],
    },
  })
  await prisma.assinaturaSaas.create({
    data: { tenantId: tenant.id, planoId: plano.id, status: "ATIVA" },
  })
  const db = prismaDoTenant(tenant.id)
  const vinculo = await db.vinculoCanal.create({
    data: {
      tenantId: tenant.id,
      userId: user.id,
      canal: "TELEGRAM",
      usuarioCanal,
      chatId: usuarioCanal,
    },
  })
  const ctx = {
    tenantId: tenant.id,
    userId: user.id,
    nomeUsuario: user.nome,
    papel: "DONO" as const,
    vinculoId: vinculo.id,
    canal: "TELEGRAM" as const,
    usuarioCanal,
    chatId: usuarioCanal,
    timezone: "America/Sao_Paulo",
  }
  return { tenant, user, db, ctx, plano, vinculo, usuarioCanal }
}

describe("créditos do assistente (#180)", () => {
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
    process.env.PRATIO_ASSISTENTE_SEGREDO = SEGREDO
    reiniciarEnvParaTestes()
  })

  it("atende a penúltima mensagem e bloqueia a seguinte sem chamar o modelo", async () => {
    const { ctx } = await prepararTenantComPlano("Cota 300", 300)
    for (let i = 0; i < 299; i++) {
      const r = await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: `m-${i}` })
      expect(r.permitido).toBe(true)
    }
    const ultima = await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "m-299" })
    expect(ultima).toMatchObject({ permitido: true, usados: 300, restantes: 0 })
    const bloqueada = await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "m-300" })
    expect(bloqueada.permitido).toBe(false)
    if (bloqueada.permitido) throw new Error("esperado bloqueio")
    expect(bloqueada.codigo).toBe("CREDITOS_ESGOTADOS")
    expect(bloqueada.texto).toContain("Confirmar e desfazer")
  })

  it("foto de nota consome 5 créditos e é idempotente por mensagemId", async () => {
    // Limite 9: após 1 foto (5) restam 4 — insuficiente para outra foto de 5.
    const { ctx } = await prepararTenantComPlano("Cota foto", 9)
    const primeira = await consumirCotaDoAssistente(ctx, { tipo: "FOTO_NOTA", mensagemId: "foto-1" })
    expect(primeira).toMatchObject({ permitido: true, usados: 5 })
    const replay = await consumirCotaDoAssistente(ctx, { tipo: "FOTO_NOTA", mensagemId: "foto-1" })
    expect(replay).toMatchObject({ permitido: true, usados: 5, jaConsumido: true })
    const semSaldo = await consumirCotaDoAssistente(ctx, { tipo: "FOTO_NOTA", mensagemId: "foto-2" })
    expect(semSaldo.permitido).toBe(false)
  })

  it("créditos extras do backoffice aumentam o limite e ficam auditados", async () => {
    const { tenant, user, ctx } = await prepararTenantComPlano("Cota extras", 2)
    await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "e-1" })
    await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "e-2" })
    expect((await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "e-3" })).permitido).toBe(false)

    await concederCreditosExtrasAssistente({
      tenantId: tenant.id,
      concedidoPorId: user.id,
      quantidade: 5,
      motivo: "Piloto de suporte",
    })
    const liberada = await consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "e-3" })
    expect(liberada).toMatchObject({ permitido: true })
    const cota = await consultarCotaDoAssistente(tenant.id)
    expect(cota.limite).toBe(7)
    expect(await prisma.auditLog.count({
      where: { tenantId: tenant.id, acao: "CONCEDER_CREDITOS_ASSISTENTE" },
    })).toBe(1)
  })

  it("isola consumo e extras entre tenants", async () => {
    const a = await prepararTenantComPlano("Cota A", 5, "1901")
    const b = await prepararTenantComPlano("Cota B", 5, "1902")
    await consumirCotaDoAssistente(a.ctx, { tipo: "MENSAGEM", mensagemId: "a-1" })
    await concederCreditosExtrasAssistente({
      tenantId: a.tenant.id,
      concedidoPorId: a.user.id,
      quantidade: 10,
      motivo: "Só para A",
    })
    const cotaB = await consultarCotaDoAssistente(b.tenant.id)
    expect(cotaB.usado).toBe(0)
    expect(cotaB.limite).toBe(5)
    expect(await prismaDoTenant(b.tenant.id).consumoCreditoAssistente.count()).toBe(0)
    expect(await prismaDoTenant(b.tenant.id).creditoExtraAssistente.count()).toBe(0)
  })

  it("duas mensagens concorrentes com 1 crédito só atendem uma", async () => {
    const { ctx } = await prepararTenantComPlano("Cota race", 1)
    const [r1, r2] = await Promise.all([
      consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "race-1" }),
      consumirCotaDoAssistente(ctx, { tipo: "MENSAGEM", mensagemId: "race-2" }),
    ])
    const permitidas = [r1, r2].filter((r) => r.permitido)
    expect(permitidas).toHaveLength(1)
  })

  it("POST /cota consome crédito e nega vínculo revogado", async () => {
    const { db, vinculo, usuarioCanal } = await prepararTenantComPlano("Cota HTTP", 50, "1810")
    const ok = await POSTCota(
      new Request("http://localhost/api/assistente/v1/cota", {
        method: "POST",
        headers: headersCanal(usuarioCanal),
        body: JSON.stringify({ tipo: "MENSAGEM", mensagemId: "http-1" }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(ok.status).toBe(200)
    await expect(ok.json()).resolves.toMatchObject({ permitido: true, usados: 1 })

    await db.vinculoCanal.update({ where: { id: vinculo.id }, data: { revogadoEm: new Date() } })
    const negado = await POSTCota(
      new Request("http://localhost/api/assistente/v1/cota", {
        method: "POST",
        headers: headersCanal(usuarioCanal),
        body: JSON.stringify({ tipo: "MENSAGEM", mensagemId: "http-2" }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(negado.status).toBe(401)
    await expect(negado.json()).resolves.toMatchObject({ code: "VINCULO_NAO_ENCONTRADO" })
  })
})
