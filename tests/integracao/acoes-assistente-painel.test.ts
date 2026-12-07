import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaPrepararAcao } from "@/lib/schemas/assistente"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import {
  desfazerAcaoDoAssistenteNoPainel,
  listarAcoesDoAssistente,
} from "@/lib/services/assistente/historico-de-acoes"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

describe("ações do assistente no painel (#179)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("lista ações com marca na timeline e desfaz pelo painel", async () => {
    const c = await montarCenarioDeProducao("Painel Acoes")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "EM_PRODUCAO")
    const vinculo = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "701", chatId: "701" },
    })
    const ctx = {
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: c.ator.papel,
      vinculoId: vinculo.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "701",
      chatId: "701",
      timezone: "America/Sao_Paulo",
    }
    const preparo = await prepararAcao(
      ctx,
      esquemaPrepararAcao.parse({
        tipo: "PEDIDO_MUDAR_STATUS",
        parametros: { numero: pedido.numero, status: "PRONTO" },
      }),
      "painel-status-1",
    )
    if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("Sem ação")
    await resolverAcao(ctx, preparo.acaoId, "confirmar")

    const evento = await db.pedidoEvento.findFirstOrThrow({
      where: { pedidoId: pedido.id, statusNovo: "PRONTO" },
    })
    expect(evento.descricao).toContain("via Telegram (Ana)")

    const lista = await listarAcoesDoAssistente(
      c.tenant.id,
      { userId: c.ator.userId, papel: "DONO", nome: "Ana" },
      { limite: 15 },
    )
    expect(lista.itens[0]).toMatchObject({
      id: preparo.acaoId,
      tipo: "PEDIDO_MUDAR_STATUS",
      status: "EXECUTADA",
      podeDesfazer: true,
    })
    expect(lista.itens[0]?.link?.href).toBe(`/pedidos/${pedido.id}`)

    const desfeita = await desfazerAcaoDoAssistenteNoPainel(
      c.tenant.id,
      { userId: c.ator.userId, papel: "DONO", nome: "Ana" },
      preparo.acaoId,
    )
    expect(desfeita).toMatchObject({ status: "DESFEITA", desfeitaVia: "painel" })
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("EM_PRODUCAO")
    expect((await db.acaoAssistente.findUniqueOrThrow({ where: { id: preparo.acaoId } })).status).toBe("DESFEITA")

    const listaDepois = await listarAcoesDoAssistente(
      c.tenant.id,
      { userId: c.ator.userId, papel: "DONO", nome: "Ana" },
      { limite: 15, status: "DESFEITA" },
    )
    expect(listaDepois.itens[0]?.statusRotulo).toBe("Desfeita (painel)")
  })

  it("atendente só vê as próprias ações e não desfaz pagamento", async () => {
    const c = await montarCenarioDeProducao("Painel Atendente")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "CONFIRMADO")
    const atendente = await prisma.user.create({
      data: {
        email: `atendente-${Date.now()}@teste.local`,
        nome: "Bia",
        passwordHash: "x",
        emailVerifiedAt: new Date(),
      },
    })
    await db.membership.create({
      data: { tenantId: c.tenant.id, userId: atendente.id, papel: "ATENDENTE" },
    })
    const vinculoDono = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "801", chatId: "801" },
    })
    const vinculoAtendente = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: atendente.id, canal: "TELEGRAM", usuarioCanal: "802", chatId: "802" },
    })

    const ctxDono = {
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: "DONO" as const,
      vinculoId: vinculoDono.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "801",
      chatId: "801",
      timezone: "America/Sao_Paulo",
    }
    const ctxAtendente = {
      tenantId: c.tenant.id,
      userId: atendente.id,
      nomeUsuario: "Bia",
      papel: "ATENDENTE" as const,
      vinculoId: vinculoAtendente.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "802",
      chatId: "802",
      timezone: "America/Sao_Paulo",
    }

    const status = await prepararAcao(
      ctxDono,
      esquemaPrepararAcao.parse({
        tipo: "PEDIDO_MUDAR_STATUS",
        parametros: { numero: pedido.numero, status: "EM_PRODUCAO" },
      }),
      "status-dono",
    )
    if (!status.acaoId) throw new Error("Sem ação de status")
    await resolverAcao(ctxDono, status.acaoId, "confirmar")

    const pagamento = await prepararAcao(
      ctxAtendente,
      esquemaPrepararAcao.parse({
        tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
        parametros: { numero: pedido.numero, metodo: "PIX", valorReais: 10 },
      }),
      "pag-atendente",
    )
    if (!pagamento.acaoId) throw new Error("Sem ação de pagamento")
    await resolverAcao(ctxAtendente, pagamento.acaoId, "confirmar")

    const vistaAtendente = await listarAcoesDoAssistente(
      c.tenant.id,
      { userId: atendente.id, papel: "ATENDENTE", nome: "Bia" },
      { limite: 15 },
    )
    expect(vistaAtendente.itens.every((item) => item.usuario.id === atendente.id)).toBe(true)
    expect(vistaAtendente.itens.find((item) => item.id === pagamento.acaoId)?.podeDesfazer).toBe(false)

    await expect(
      desfazerAcaoDoAssistenteNoPainel(
        c.tenant.id,
        { userId: atendente.id, papel: "ATENDENTE", nome: "Bia" },
        pagamento.acaoId,
      ),
    ).rejects.toMatchObject({ status: 403 })

    const vistaDono = await listarAcoesDoAssistente(
      c.tenant.id,
      { userId: c.ator.userId, papel: "DONO", nome: "Ana" },
      { limite: 15 },
    )
    expect(vistaDono.itens.length).toBeGreaterThanOrEqual(2)
  })

  it("isola ações entre tenants", async () => {
    const a = await montarCenarioDeProducao("Tenant A Acoes")
    const b = await criarTenantDeTeste("Tenant B Acoes")
    const dbA = prismaDoTenant(a.tenant.id)
    const pedido = await a.pedido(0, 1, "CONFIRMADO")
    const vinculo = await dbA.vinculoCanal.create({
      data: { tenantId: a.tenant.id, userId: a.ator.userId, canal: "TELEGRAM", usuarioCanal: "901", chatId: "901" },
    })
    const ctx = {
      tenantId: a.tenant.id,
      userId: a.ator.userId,
      nomeUsuario: "Ana",
      papel: a.ator.papel,
      vinculoId: vinculo.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "901",
      chatId: "901",
      timezone: "America/Sao_Paulo",
    }
    const preparo = await prepararAcao(
      ctx,
      esquemaPrepararAcao.parse({
        tipo: "PEDIDO_MUDAR_STATUS",
        parametros: { numero: pedido.numero, status: "EM_PRODUCAO" },
      }),
      "iso-1",
    )
    if (!preparo.acaoId) throw new Error("Sem ação")
    await resolverAcao(ctx, preparo.acaoId, "confirmar")

    const listaB = await listarAcoesDoAssistente(
      b.tenant.id,
      { userId: b.user.id, papel: "DONO", nome: b.user.nome },
      { limite: 15 },
    )
    expect(listaB.itens).toEqual([])
    await expect(
      desfazerAcaoDoAssistenteNoPainel(
        b.tenant.id,
        { userId: b.user.id, papel: "DONO", nome: b.user.nome },
        preparo.acaoId,
      ),
    ).rejects.toMatchObject({ status: 404 })
  })
})
