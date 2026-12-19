import { hashSync } from "bcryptjs"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoAssistenteMcp } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { chaveIdempotenciaCriacaoPedido } from "@/lib/services/assistente/acoes-pedido-criar"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

describe("RF-1307 criar pedido MCP: idempotência e papéis", () => {
  beforeAll(async () => {
    reiniciarEnvParaTestes()
    await limparBanco()
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })
  beforeEach(async () => {
    await limparBanco()
    reiniciarEnvParaTestes()
  })

  it("preparar não cria pedido; confirmar é idempotente sob repetição e concorrência", async () => {
    const c = await montarCenarioDeProducao("MCP Idempotencia")
    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Idem MCP")
    const ctx = {
      tokenId: criado.id,
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      papel: "DONO" as const,
      nomeUsuario: "Ana",
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura", "escrita"],
      modulos: [],
    }
    const assistente = comoContextoAssistenteMcp(ctx)
    const parametros = {
      clienteId: c.cliente.id,
      itens: [{ produtoId: c.produtoId, quantidade: 2 }],
      tipoEntrega: "RETIRADA" as const,
      dataEntrega: "2099-02-01" as const,
      taxaEntregaCentavos: 0,
      confirmarAoCriar: false,
    }

    await comContextoMcp(ctx, async () => {
      const preparo = await prepararAcao(
        assistente,
        { tipo: "PEDIDO_CRIAR", parametros },
        `mcp:${criado.id}:idem-1`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      expect(preparo.status).toBe("PENDENTE")
      expect(await prismaDoTenant(c.tenant.id).pedido.count()).toBe(0)

      const repetirPreparo = await prepararAcao(
        assistente,
        { tipo: "PEDIDO_CRIAR", parametros },
        `mcp:${criado.id}:idem-1`,
      )
      expect(repetirPreparo).toMatchObject({ acaoId: preparo.acaoId, status: "PENDENTE" })
      expect(await prismaDoTenant(c.tenant.id).pedido.count()).toBe(0)

      const [a, b] = await Promise.all([
        resolverAcao(assistente, preparo.acaoId, "confirmar"),
        resolverAcao(assistente, preparo.acaoId, "confirmar"),
      ]) as [{ status: string; pedidoId: string; numero: number }, { status: string; pedidoId: string; numero: number }]
      expect(a.status).toBe("EXECUTADA")
      expect(b.status).toBe("EXECUTADA")
      expect(a.pedidoId).toBe(b.pedidoId)
      expect(a.numero).toBe(b.numero)

      const terceira = await resolverAcao(assistente, preparo.acaoId, "confirmar") as {
        status: string
        pedidoId: string
      }
      expect(terceira).toMatchObject({ status: "EXECUTADA", pedidoId: a.pedidoId })

      const pedidos = await prismaDoTenant(c.tenant.id).pedido.findMany({
        where: { chaveIdempotencia: chaveIdempotenciaCriacaoPedido(preparo.acaoId) },
      })
      expect(pedidos).toHaveLength(1)
      expect(pedidos[0]?.status).toBe("PENDENTE")
      expect(pedidos[0]?.clienteId).toBe(c.cliente.id)
    })
  })

  it("Cozinha não prepara criação; Atendente prepara e confirma", async () => {
    const c = await montarCenarioDeProducao("MCP Papeis")
    const cozinha = await prisma.user.create({
      data: {
        email: `cozinha-${Date.now()}@teste.local`,
        nome: "Cozinha",
        passwordHash: hashSync("senha-de-teste-123", 4),
        emailVerifiedAt: new Date(),
      },
    })
    await prisma.membership.create({
      data: { tenantId: c.tenant.id, userId: cozinha.id, papel: "COZINHA" },
    })
    const atendente = await prisma.user.create({
      data: {
        email: `atendente-${Date.now()}@teste.local`,
        nome: "Atendente",
        passwordHash: hashSync("senha-de-teste-123", 4),
        emailVerifiedAt: new Date(),
      },
    })
    await prisma.membership.create({
      data: { tenantId: c.tenant.id, userId: atendente.id, papel: "ATENDENTE" },
    })

    const tokenCozinha = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Tok Cozinha")
    await prismaDoTenant(c.tenant.id).tokenAssistente.update({
      where: { id: tokenCozinha.id },
      data: { userId: cozinha.id },
    })
    const ctxCozinha = {
      tokenId: tokenCozinha.id,
      tenantId: c.tenant.id,
      userId: cozinha.id,
      papel: "COZINHA" as const,
      nomeUsuario: "Cozinha",
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura", "escrita"],
      modulos: [],
    }

    await comContextoMcp(ctxCozinha, async () => {
      await expect(
        prepararAcao(
          comoContextoAssistenteMcp(ctxCozinha),
          {
            tipo: "PEDIDO_CRIAR",
            parametros: {
              clienteId: c.cliente.id,
              itens: [{ produtoId: c.produtoId, quantidade: 1 }],
              tipoEntrega: "RETIRADA",
              dataEntrega: "2099-03-01",
              taxaEntregaCentavos: 0,
              confirmarAoCriar: false,
            },
          },
          `mcp:${tokenCozinha.id}:cozinha`,
        ),
      ).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
    })
    expect(await prismaDoTenant(c.tenant.id).pedido.count()).toBe(0)

    const tokenAtendente = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Tok Atendente")
    await prismaDoTenant(c.tenant.id).tokenAssistente.update({
      where: { id: tokenAtendente.id },
      data: { userId: atendente.id },
    })
    const ctxAtendente = {
      tokenId: tokenAtendente.id,
      tenantId: c.tenant.id,
      userId: atendente.id,
      papel: "ATENDENTE" as const,
      nomeUsuario: "Atendente",
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura", "escrita"],
      modulos: [],
    }
    await comContextoMcp(ctxAtendente, async () => {
      const preparo = await prepararAcao(
        comoContextoAssistenteMcp(ctxAtendente),
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-03-02",
            taxaEntregaCentavos: 0,
            confirmarAoCriar: false,
          },
        },
        `mcp:${tokenAtendente.id}:atendente`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      const confirmado = await resolverAcao(
        comoContextoAssistenteMcp(ctxAtendente),
        preparo.acaoId,
        "confirmar",
      ) as { status: string; pedidoId: string }
      expect(confirmado.status).toBe("EXECUTADA")
      expect(
        (await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: confirmado.pedidoId } })).status,
      ).toBe("PENDENTE")
    })
  })
})
