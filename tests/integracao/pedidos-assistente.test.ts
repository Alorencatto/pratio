import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaPrepararAcao } from "@/lib/schemas/assistente"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { consultaPedidoDetalhe } from "@/lib/services/assistente/consultas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

function ctxTelegram(
  c: { tenant: { id: string }; ator: { userId: string; papel: "DONO" | "GERENTE" | "ATENDENTE" | "COZINHA" | "ENTREGADOR" } },
  vinculoId: string,
  chatId: string,
  papel = c.ator.papel,
) {
  return {
    tenantId: c.tenant.id,
    userId: c.ator.userId,
    nomeUsuario: "Ana",
    papel,
    vinculoId,
    canal: "TELEGRAM" as const,
    usuarioCanal: chatId,
    chatId,
    timezone: "America/Sao_Paulo",
  }
}

describe("status do pedido via assistente", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("aceita o tipo antigo de entrega e recusa cancelamento sem o painel", () => {
    expect(esquemaPrepararAcao.parse({ tipo: "PEDIDO_ENTREGAR", parametros: { numero: "8" } })).toEqual({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: 8, status: "ENTREGUE" },
    })
    expect(() => esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: 8, status: "CANCELADO" },
    })).toThrow()
  })

  it("prepara, confirma uma vez e desfaz a mudança de status", async () => {
    const c = await montarCenarioDeProducao("Status Assistente")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "EM_PRODUCAO")
    const vinculo = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "401", chatId: "401" },
    })
    const ctx = {
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: c.ator.papel,
      vinculoId: vinculo.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "401",
      chatId: "401",
      timezone: "America/Sao_Paulo",
    }
    const entrada = esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "PRONTO" },
    })
    const preparo = await prepararAcao(ctx, entrada, "mensagem-status-1")
    if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("A prévia não produziu uma ação.")
    expect(preparo.previa).toMatchObject({ de: "EM_PRODUCAO", para: "PRONTO", numero: pedido.numero })
    expect((await prepararAcao(ctx, entrada, "mensagem-status-1")).acaoId).toBe(preparo.acaoId)
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("EM_PRODUCAO")

    await expect(resolverAcao({ ...ctx, chatId: "402" }, preparo.acaoId, "confirmar")).rejects.toMatchObject({ status: 404 })
    await expect(resolverAcao(ctx, "ultima", "confirmar")).resolves.toMatchObject({ status: "EXECUTADA", numero: pedido.numero })
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("PRONTO")
    expect(await db.auditLog.count({ where: { entidadeId: pedido.id, acao: "STATUS" } })).toBe(1)
    expect(await db.pedidoEvento.count({ where: { pedidoId: pedido.id, statusNovo: "PRONTO" } })).toBe(1)
    const resultados = await Promise.all([
      resolverAcao(ctx, preparo.acaoId, "confirmar"),
      resolverAcao(ctx, preparo.acaoId, "confirmar"),
    ])
    expect(resultados[0]).toEqual(resultados[1])

    expect(await resolverAcao(ctx, preparo.acaoId, "desfazer")).toMatchObject({ status: "DESFEITA" })
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("EM_PRODUCAO")
    expect((await prepararAcao(ctx, entrada, "mensagem-status-1")).acaoId).toBe(preparo.acaoId)
    await expect(prepararAcao(ctx, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "ENTREGUE" },
    }), "mensagem-status-1")).rejects.toMatchObject({ code: "CHAVE_REUTILIZADA" })
    await expect(prepararAcao(ctx, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "EM_PRODUCAO" },
    }), "mensagem-igual")).rejects.toMatchObject({ code: "TRANSICAO_INVALIDA" })
    await expect(prepararAcao(ctx, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: 999_999, status: "PRONTO" },
    }), "mensagem-ausente")).rejects.toMatchObject({ status: 404 })

    const obsoleta = await prepararAcao(ctx, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "CONFIRMADO" },
    }), "mensagem-obsoleta")
    if (!obsoleta.acaoId) throw new Error("A prévia não produziu uma ação.")
    await db.pedido.update({ where: { id: pedido.id }, data: { status: "PRONTO" } })
    await expect(resolverAcao(ctx, obsoleta.acaoId, "confirmar")).rejects.toMatchObject({ code: "PREVIA_DESATUALIZADA" })
    expect((await db.acaoAssistente.findUniqueOrThrow({ where: { id: obsoleta.acaoId } })).status).toBe("FALHOU")
  })

  it("permite que o atendente confirme o status", async () => {
    const c = await montarCenarioDeProducao("Status Atendente")
    await prisma.membership.updateMany({ where: { userId: c.ator.userId }, data: { papel: "ATENDENTE" } })
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "CONFIRMADO")
    const vinculo = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "501", chatId: "501" },
    })
    const preparo = await prepararAcao({
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: "ATENDENTE",
      vinculoId: vinculo.id,
      canal: "TELEGRAM",
      usuarioCanal: "501",
      chatId: "501",
      timezone: "America/Sao_Paulo",
    }, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "EM_PRODUCAO" },
    }), "mensagem-atendente")
    if (!preparo.acaoId) throw new Error("A prévia não produziu uma ação.")
    await resolverAcao({
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: "ATENDENTE",
      vinculoId: vinculo.id,
      canal: "TELEGRAM",
      usuarioCanal: "501",
      chatId: "501",
      timezone: "America/Sao_Paulo",
    }, preparo.acaoId, "confirmar")
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("EM_PRODUCAO")
  })

  it("prepara e confirma status pelo WhatsApp com BSUID diferente do wa_id", async () => {
    const c = await montarCenarioDeProducao("Status WhatsApp")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "EM_PRODUCAO")
    const usuarioCanal = "bsuid-piloto-wa-1"
    const chatId = "5511999990001"
    const vinculo = await db.vinculoCanal.create({
      data: {
        tenantId: c.tenant.id,
        userId: c.ator.userId,
        canal: "WHATSAPP",
        usuarioCanal,
        chatId,
      },
    })
    const ctx = {
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: c.ator.papel,
      vinculoId: vinculo.id,
      canal: "WHATSAPP" as const,
      usuarioCanal,
      chatId,
      timezone: "America/Sao_Paulo",
    }
    const entrada = esquemaPrepararAcao.parse({
      tipo: "PEDIDO_MUDAR_STATUS",
      parametros: { numero: pedido.numero, status: "PRONTO" },
    })
    const preparo = await prepararAcao(ctx, entrada, "mensagem-wa-status-1")
    if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("A prévia não produziu uma ação.")
    expect(preparo.previa).toMatchObject({ de: "EM_PRODUCAO", para: "PRONTO", numero: pedido.numero })
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("EM_PRODUCAO")

    await expect(resolverAcao(ctx, preparo.acaoId, "confirmar")).resolves.toMatchObject({
      status: "EXECUTADA",
      numero: pedido.numero,
    })
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("PRONTO")
    const acao = await db.acaoAssistente.findUniqueOrThrow({ where: { id: preparo.acaoId } })
    expect(acao.tenantId).toBe(c.tenant.id)
    expect(acao.vinculoId).toBe(vinculo.id)
    expect(acao.chatId).toBe(chatId)
    expect((await db.vinculoCanal.findUniqueOrThrow({ where: { id: vinculo.id } })).canal).toBe("WHATSAPP")
  })
})

describe("detalhe e pagamento do pedido via assistente", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("converte reais em centavos no schema de pagamento", () => {
    expect(esquemaPrepararAcao.parse({
      tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
      parametros: { numero: 8, metodo: "PIX", valorReais: 50 },
    })).toEqual({
      tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
      parametros: { numero: 8, metodo: "PIX", valorCentavos: 5000 },
    })
  })

  it("mostra o detalhe com pagamento para o dono e sem para a cozinha", async () => {
    const c = await montarCenarioDeProducao("Detalhe Assistente")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "CONFIRMADO")
    await db.pagamento.create({
      data: {
        tenantId: c.tenant.id,
        pedidoId: pedido.id,
        metodo: "PIX",
        valorCentavos: 300,
        status: "CONFIRMADO",
        pagoEm: new Date(),
        registradoPorId: c.ator.userId,
      },
    })
    const vinculo = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "601", chatId: "601" },
    })
    const dono = await consultaPedidoDetalhe(ctxTelegram(c, vinculo.id, "601"), pedido.numero)
    expect(dono.texto).toContain("Pago")
    expect(dono.dados.pagamentos).toHaveLength(1)

    await prisma.membership.updateMany({ where: { userId: c.ator.userId }, data: { papel: "COZINHA" } })
    const cozinha = await consultaPedidoDetalhe(ctxTelegram(c, vinculo.id, "601", "COZINHA"), pedido.numero)
    expect(cozinha.texto).not.toContain("Pago")
    expect(cozinha.dados.pagamentos).toEqual([])
    expect(cozinha.dados.cliente).toEqual({ id: c.cliente.id, nome: c.cliente.nome })
  })

  it("prepara, confirma e desfaz pagamento; atendente não desfaz", async () => {
    const c = await montarCenarioDeProducao("Pagamento Assistente")
    const db = prismaDoTenant(c.tenant.id)
    const pedido = await c.pedido(0, 1, "CONFIRMADO")
    const vinculo = await db.vinculoCanal.create({
      data: { tenantId: c.tenant.id, userId: c.ator.userId, canal: "TELEGRAM", usuarioCanal: "701", chatId: "701" },
    })
    const ctx = ctxTelegram(c, vinculo.id, "701")
    const entrada = esquemaPrepararAcao.parse({
      tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
      parametros: { numero: pedido.numero, metodo: "PIX", valorReais: 5 },
    })
    expect(entrada.parametros).toMatchObject({ valorCentavos: 500 })
    const preparo = await prepararAcao(ctx, entrada, "mensagem-pag-1")
    if (!preparo.acaoId) throw new Error("A prévia não produziu uma ação.")
    expect((await prepararAcao(ctx, entrada, "mensagem-pag-1")).acaoId).toBe(preparo.acaoId)

    await expect(prepararAcao(ctx, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
      parametros: { numero: pedido.numero, metodo: "PIX", valorReais: 1000 },
    }), "mensagem-pag-excesso")).rejects.toMatchObject({ code: "VALOR_ACIMA_DO_SALDO" })

    const confirmado = await resolverAcao(ctx, preparo.acaoId, "confirmar") as { pagamentoId: string }
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).statusPagamento).toBe("PARCIAL")
    expect(await db.pagamento.count({ where: { pedidoId: pedido.id, status: "CONFIRMADO" } })).toBe(1)

    expect(await resolverAcao(ctx, preparo.acaoId, "desfazer")).toMatchObject({ status: "DESFEITA" })
    expect(await db.pagamento.count({ where: { pedidoId: pedido.id, status: "ESTORNADO" } })).toBe(1)
    expect((await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).statusPagamento).toBe("ESTORNADO")

    await prisma.membership.updateMany({ where: { userId: c.ator.userId }, data: { papel: "ATENDENTE" } })
    const ctxAtendente = ctxTelegram(c, vinculo.id, "701", "ATENDENTE")
    const preparoAtendente = await prepararAcao(ctxAtendente, esquemaPrepararAcao.parse({
      tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
      parametros: { numero: pedido.numero, metodo: "DINHEIRO", valorReais: 3 },
    }), "mensagem-pag-atendente")
    if (!preparoAtendente.acaoId) throw new Error("A prévia não produziu uma ação.")
    await resolverAcao(ctxAtendente, preparoAtendente.acaoId, "confirmar")
    await expect(resolverAcao(ctxAtendente, preparoAtendente.acaoId, "desfazer")).rejects.toMatchObject({
      code: "SEM_PERMISSAO",
    })
    void confirmado
  })
})
