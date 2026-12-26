import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoAssistenteMcp } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { listarPedidosDoCliente } from "@/lib/services/clientes"
import { listarPedidos } from "@/lib/services/pedidos"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"
import { chamadaMcp } from "./mcp-ajudantes"

async function lerJsonOuSse(resposta: Response): Promise<Record<string, unknown>> {
  const texto = await resposta.text()
  const tipo = resposta.headers.get("content-type") ?? ""
  if (tipo.includes("text/event-stream")) {
    const linha = texto
      .split("\n")
      .find((l) => l.startsWith("data: ") && l.includes("jsonrpc"))
    if (!linha) throw new Error(`SSE sem payload JSON-RPC: ${texto}`)
    return JSON.parse(linha.slice("data: ".length)) as Record<string, unknown>
  }
  return JSON.parse(texto) as Record<string, unknown>
}

describe("MCP ajustes de contrato (#233)", () => {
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

  it("token só leitura não lista tools de escrita e chamada direta responde SEM_PERMISSAO (403)", async () => {
    const a = await criarTenantDeTeste("MCP Leitura")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "So Leitura")
    await prisma.tokenAssistente.update({ where: { id: criado.id }, data: { escopos: ["leitura"] } })

    const listResp = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })
    expect(listResp.status).toBe(200)
    const listJson = await lerJsonOuSse(listResp)
    const tools = ((listJson.result as { tools: { name: string }[] }).tools ?? []).map((t) => t.name)
    expect(tools).toContain("pratio_resumo_hoje")
    expect(tools).toContain("pratio_cardapio")
    expect(tools).toContain("pratio_comparativo")
    expect(tools).not.toContain("pratio_pedido_preparar")
    expect(tools).not.toContain("pratio_lista_gerar")
    expect(tools).not.toContain("pratio_acao_confirmar")

    const callResp = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "pratio_pedido_preparar",
        arguments: {
          clienteId: "cli-1",
          itens: [{ produtoId: "prod-1", quantidade: 1 }],
          tipoEntrega: "RETIRADA",
          dataEntrega: "2099-01-15",
          taxaEntregaCentavos: 0,
        },
      },
    })
    const callJson = await lerJsonOuSse(callResp)
    expect(callJson.result).toMatchObject({
      isError: true,
      structuredContent: { code: "SEM_PERMISSAO" },
    })
    expect(await prismaDoTenant(a.tenant.id).pedido.count()).toBe(0)
  })

  it("token leitura + escrita lista tools de escrita, prompts atalhos e detalhes", async () => {
    const a = await criarTenantDeTeste("MCP Completo")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Completo")

    const listResp = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })
    const listJson = await lerJsonOuSse(listResp)
    const tools = (listJson.result as { tools: { name: string; description?: string }[] }).tools
    const nomes = tools.map((t) => t.name)
    expect(nomes).toContain("pratio_pedido_preparar")
    expect(nomes).toContain("pratio_lista_gerar")
    expect(nomes).toContain("pratio_cardapio")
    expect(nomes).toContain("pratio_comparativo")

    const preparar = tools.find((t) => t.name === "pratio_pedido_preparar")
    expect(preparar?.description).toContain("Este campo não grava o pedido e não substitui pratio_acao_confirmar")

    const promptsResp = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 2,
      method: "prompts/list",
      params: {},
    })
    const promptsJson = await lerJsonOuSse(promptsResp)
    const prompts = ((promptsJson.result as { prompts: { name: string }[] }).prompts ?? []).map((p) => p.name)
    expect(prompts).toEqual(expect.arrayContaining(["como_esta_o_dia", "fechar_este_pedido"]))

    const promptDia = await lerJsonOuSse(
      await chamadaMcp(criado.token, {
        jsonrpc: "2.0",
        id: 3,
        method: "prompts/get",
        params: { name: "como_esta_o_dia" },
      }),
    )
    expect(JSON.stringify(promptDia.result)).toContain("pratio_resumo_hoje")

    const promptPedido = await lerJsonOuSse(
      await chamadaMcp(criado.token, {
        jsonrpc: "2.0",
        id: 4,
        method: "prompts/get",
        params: { name: "fechar_este_pedido" },
      }),
    )
    const txtPedido = JSON.stringify(promptPedido.result)
    expect(txtPedido).toContain("pratio_acao_confirmar")
    expect(txtPedido).toContain("confirmarAoCriar")
  })

  it("pedido criado via MCP mantém canal MANUAL e exibe criadoViaMcp; pedido do painel não", async () => {
    const c = await montarCenarioDeProducao("MCP Marca Lista")
    const pedidoPainel = await c.pedido(0, 1, "PENDENTE")

    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Marca")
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

    await comContextoMcp(ctx, async () => {
      const amanha = somarDias(hojeNoFuso("America/Sao_Paulo"), 1)
      const preparo = await prepararAcao(
        assistente,
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: amanha,
            taxaEntregaCentavos: 0,
            confirmarAoCriar: false,
          },
        },
        `mcp:${criado.id}:marca-1`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem acaoId")
      const confirmado = (await resolverAcao(assistente, preparo.acaoId, "confirmar")) as { pedidoId: string }

      const lista = await listarPedidos(c.tenant.id, { limite: 15 }, "DONO")
      const itemMcp = lista.itens.find((p) => p.id === confirmado.pedidoId)
      const itemPainel = lista.itens.find((p) => p.id === pedidoPainel.id)
      expect(itemMcp?.canal).toBe("MANUAL")
      expect(itemMcp?.criadoViaMcp).toBe(true)
      expect(itemPainel?.canal).toBe("MANUAL")
      expect(itemPainel?.criadoViaMcp).toBe(false)

      const hist = await listarPedidosDoCliente(c.tenant.id, c.cliente.id, { limite: 15 })
      const histMcp = hist.itens.find((p) => p.id === confirmado.pedidoId)
      const histPainel = hist.itens.find((p) => p.id === pedidoPainel.id)
      expect(histMcp?.criadoViaMcp).toBe(true)
      expect(histPainel?.criadoViaMcp).toBe(false)
    })
  })
})
