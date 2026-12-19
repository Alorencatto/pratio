import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoConsulta } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import {
  consultaAgenda,
  consultaAlertas,
  consultaEntregas,
  consultaEstoque,
  consultaHoje,
  consultaMargens,
  consultaPedidoDetalhe,
  consultaPedidos,
  consultaProducao,
} from "@/lib/services/assistente/consultas"
import { consultarLista } from "@/lib/services/assistente/listas-compras"
import {
  criarTokenMcp,
  listarTokensMcp,
  revogarTokenMcp,
} from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { chamadaMcp } from "./mcp-ajudantes"

describe("API MCP (#187, #188)", () => {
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

  it("nega chamada sem Authorization com 401 e WWW-Authenticate", async () => {
    const resposta = await chamadaMcp(null, { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} })
    expect(resposta.status).toBe(401)
    expect(resposta.headers.get("www-authenticate")).toMatch(/Bearer/i)
    await expect(resposta.json()).resolves.toMatchObject({ code: "NAO_AUTENTICADO" })
  })

  it("token do tenant A não lê pedido do tenant B", async () => {
    const a = await criarTenantDeTeste("MCP A")
    const b = await criarTenantDeTeste("MCP B")
    const clienteB = await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Cliente B", telefone: "+5511999990002" },
    })
    await prismaDoTenant(b.tenant.id).pedido.create({
      data: {
        tenantId: b.tenant.id,
        clienteId: clienteB.id,
        numero: 42,
        status: "CONFIRMADO",
        dataEntrega: paraDataDoBanco("2026-12-12"),
        subtotalCentavos: 1000,
        totalCentavos: 1000,
        publicToken: `tok-mcp-${b.tenant.id}-42`,
      },
    })

    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Claude A")
    const ctx = {
      tokenId: criado.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO" as const,
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: [],
    }

    await expect(
      comContextoMcp(ctx, () => consultaPedidoDetalhe(comoContextoConsulta(ctx), 42)),
    ).rejects.toMatchObject({ code: "NAO_ENCONTRADO" })

    const hoje = await comContextoMcp(ctx, () => consultaHoje(comoContextoConsulta(ctx)))
    expect(hoje.texto).toBeTruthy()
  })

  it("token válido lista tools de leitura, escrita, agenda e compra", async () => {
    const a = await criarTenantDeTeste("MCP Tools")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Claude Tools")
    expect(criado).toMatchObject({ token: expect.stringContaining("prt_mcp_") })
    const noBanco = await prisma.tokenAssistente.findUniqueOrThrow({ where: { id: criado.id } })
    expect(noBanco.escopos).toEqual(expect.arrayContaining(["leitura", "escrita"]))

    const resposta = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })
    expect(resposta.status).toBeLessThan(500)
    const texto = await resposta.text()
    for (const tool of [
      "pratio_resumo_hoje",
      "pratio_pedidos",
      "pratio_pedido_detalhe",
      "pratio_entregas",
      "pratio_producao",
      "pratio_lista_compras",
      "pratio_estoque",
      "pratio_alertas",
      "pratio_margens",
      "pratio_agenda",
      "pratio_clientes",
      "pratio_produtos",
      "pratio_fechamento",
      "pratio_cmv",
      "pratio_cliente_pedidos",
      "pratio_pacotes_cliente",
      "pratio_pacote_extrato",
      "pratio_estoque_produtos",
      "pratio_lotes",
      "pratio_movimentacoes_insumo",
      "pratio_receitas",
      "pratio_receita",
      "pratio_alergenicos",
      "pratio_nutricao",
      "pratio_compras",
      "pratio_compra",
      "pratio_fornecedores",
      "pratio_ordem_do_dia",
      "pratio_ordens_periodo",
      "pratio_marcacoes_periodo",
      "pratio_pix_pedido",
      "pratio_mensagem_pedido",
      "pratio_pedido_preparar",
      "pratio_pedido_cancelar",
      "pratio_pedido_mudar_status",
      "pratio_pedido_registrar_pagamento",
      "pratio_lista_marcar_comprado",
      "pratio_acao_confirmar",
      "pratio_acao_cancelar",
      "pratio_acao_desfazer",
      "pratio_compra_ler_itens",
      "pratio_compra_preparar",
    ]) {
      expect(texto).toContain(tool)
    }
  })

  it("dono do tenant A não revoga token do tenant B", async () => {
    const a = await criarTenantDeTeste("MCP Isol A")
    const b = await criarTenantDeTeste("MCP Isol B")
    const tokenB = await criarTokenMcp(b.tenant.id, b.user.id, "DONO", "Token B")

    await expect(revogarTokenMcp(a.tenant.id, a.user.id, "DONO", tokenB.id)).rejects.toMatchObject({
      code: "NAO_ENCONTRADO",
    })

    const listaB = await listarTokensMcp(b.tenant.id, b.user.id, "DONO")
    expect(listaB.itens.some((t) => t.id === tokenB.id && !t.revogadoEm)).toBe(true)
  })

  it("token em claro não fica no banco", async () => {
    const a = await criarTenantDeTeste("MCP Hash")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Segredo")
    const noBanco = await prisma.tokenAssistente.findUniqueOrThrow({ where: { id: criado.id } })
    expect(noBanco.tokenHash).not.toBe(criado.token)
    expect(JSON.stringify(noBanco)).not.toContain(criado.token)
  })

  it("cada tool MCP do tenant A não enxerga dados do tenant B", async () => {
    const a = await criarTenantDeTeste("MCP Isol Tools A")
    const b = await criarTenantDeTeste("MCP Isol Tools B")
    await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Só no B", telefone: "+5511999990099" },
    })
    await prismaDoTenant(b.tenant.id).insumo.create({
      data: {
        tenantId: b.tenant.id,
        nome: "Insumo só B",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 100,
        custoPorUnidadeBaseCentavos: 0.1,
      },
    })

    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Isolamento")
    const ctx = {
      tokenId: criado.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO" as const,
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: [],
    }
    const consulta = comoContextoConsulta(ctx)
    const data = "2026-12-12" as ISODateString

    await comContextoMcp(ctx, async () => {
      const pedidos = await consultaPedidos(consulta, { cliente: "Só no B" })
      expect(pedidos.dados.itens).toHaveLength(0)

      await expect(consultaPedidoDetalhe(consulta, 999_999)).rejects.toMatchObject({ code: "NAO_ENCONTRADO" })

      const entregas = await consultaEntregas(consulta, data)
      expect(entregas.dados.itens).toHaveLength(0)

      const producao = await consultaProducao(consulta, { inicio: data })
      expect(producao.dados.produtos).toHaveLength(0)

      const estoque = await consultaEstoque(consulta, { busca: "Insumo só B" })
      expect(estoque.dados.itens).toHaveLength(0)

      const alertas = await consultaAlertas(consulta)
      expect(alertas.dados.estoqueAbaixoDoMinimo.every((i) => !("nome" in i) || i.nome !== "Insumo só B")).toBe(true)

      const margens = await consultaMargens(consulta, { inicio: data, produto: "Só no B" })
      expect(margens.dados.porProduto).toHaveLength(0)

      const lista = await consultarLista(consulta, { dias: 7, incluirPendentes: false })
      expect(lista.dados.grupos.every((g) => !g.itens.some((i) => i.insumo === "Insumo só B"))).toBe(true)

      const hoje = await consultaHoje(consulta, data)
      expect(hoje.dados).toBeTruthy()

      const agenda = await consultaAgenda(consulta, { data })
      expect(agenda.dados).toMatchObject({ data })
    })
  })
})
