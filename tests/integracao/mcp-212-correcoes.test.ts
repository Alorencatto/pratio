import { PrismaPg } from "@prisma/adapter-pg"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoAssistenteMcp, comoContextoConsulta } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import { PrismaClient } from "@/lib/generated/prisma/client"
import { executarTool } from "@/lib/mcp/tools-comum"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { exigirAcessoCompraAssistente, lerCompraPorItens } from "@/lib/services/assistente/compras-leitura"
import { consultaClientes } from "@/lib/services/assistente/consultas-catalogo"
import { consultaPedidoDetalhe, consultaPedidos } from "@/lib/services/assistente/consultas"
import { consultarLista } from "@/lib/services/assistente/listas-compras"
import { criarCliente } from "@/lib/services/clientes"
import { criarPedido, criarPedidoNaTransacao } from "@/lib/services/pedidos"
import { obterRascunhoDeCompra } from "@/lib/services/rascunhos-compra"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import { urlBancoDeTeste } from "../banco-de-teste"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

function ctxMcp(tenantId: string, userId: string, tokenId: string, papel: "DONO" | "GERENTE" | "COZINHA" = "DONO") {
  return { tokenId, tenantId, userId, papel, nomeUsuario: "Ana", timezone: "America/Sao_Paulo", origemCliente: "teste", escopos: ["leitura", "escrita"], modulos: [] }
}

function clientPoolMax1() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: urlBancoDeTeste(), max: 1, connectionTimeoutMillis: 5_000 }),
  })
}

describe("MCP correções #212", () => {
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

  it("compra: leituras do preparo reusam o tx com pool max=1", async () => {
    const a = await criarTenantDeTeste("MCP Compra Pool")
    const dbTenant = prismaDoTenant(a.tenant.id)
    await dbTenant.tenantModulo.create({ data: { tenantId: a.tenant.id, modulo: "ESTOQUE", ativo: true } })
    const frango = await dbTenant.insumo.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Frango",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 1800,
        custoPorUnidadeBaseCentavos: 1.8,
      },
    })
    await dbTenant.apelidoInsumo.create({
      data: {
        tenantId: a.tenant.id,
        insumoId: frango.id,
        textoNormalizado: normalizarTextoDeCorrespondencia("FILE PEITO FGO KG"),
        escopoFornecedor: "",
      },
    })
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Compra pool")
    const ctx = ctxMcp(a.tenant.id, a.user.id, criado.id)
    const assistente = comoContextoAssistenteMcp(ctx)
    const leitura = await lerCompraPorItens(assistente, {
      estabelecimento: "Atacado",
      data: "2026-12-12",
      itens: [{
        descricao: "FILE PEITO FGO KG",
        quantidade: 2,
        unidade: "KG",
        precoTotalCentavos: 3600,
        embalagemQuantidade: null,
        embalagemUnidade: null,
      }],
    })

    const db = clientPoolMax1()
    try {
      const inicio = Date.now()
      await db.$transaction(async (tx) => {
        const transacao = tx as unknown as TransacaoDoTenant
        await exigirAcessoCompraAssistente(assistente, transacao)
        const rascunho = await obterRascunhoDeCompra(a.tenant.id, leitura.dados.rascunhoId, transacao)
        expect(rascunho.id).toBe(leitura.dados.rascunhoId)
      }, { timeout: 5_000 })
      expect(Date.now() - inicio).toBeLessThan(4_000)
    } finally {
      await db.$disconnect()
    }

    await comContextoMcp(ctx, async () => {
      const inicio = Date.now()
      const preparo = await prepararAcao(
        assistente,
        { tipo: "COMPRA_REGISTRAR", parametros: { rascunhoId: leitura.dados.rascunhoId } },
        `mcp:${criado.id}:compra-pool`,
      )
      expect(Date.now() - inicio).toBeLessThan(4_000)
      expect(preparo).toMatchObject({ acaoId: expect.any(String), status: "PENDENTE" })
    })
  })

  it("confirmação de pedido com desconto conclui validando aprovação no mesmo tx (pool max=1)", async () => {
    const c = await montarCenarioDeProducao("MCP Desconto")
    const db = clientPoolMax1()
    try {
      const inicio = Date.now()
      await db.$transaction(async (tx) => {
        const pedido = await criarPedidoNaTransacao(
          tx,
          c.tenant.id,
          c.ator,
          {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-05-01",
            taxaEntregaCentavos: 0,
            desconto: { tipo: "PERCENTUAL", percent: 10 },
            descontoMotivo: "Cliente fiel",
            confirmarAoCriar: true,
          },
          { clienteId: c.cliente.id, confirmar: true, motivoDesconto: "Cliente fiel", timezone: "America/Sao_Paulo" },
        )
        expect(pedido.descontoCentavos).toBeGreaterThan(0)
      }, { timeout: 5_000 })
      expect(Date.now() - inicio).toBeLessThan(4_000)
    } finally {
      await db.$disconnect()
    }

    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Desconto")
    const ctx = ctxMcp(c.tenant.id, c.ator.userId, criado.id)
    const assistente = comoContextoAssistenteMcp(ctx)
    await comContextoMcp(ctx, async () => {
      const preparo = await prepararAcao(
        assistente,
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-05-03",
            taxaEntregaCentavos: 0,
            desconto: { tipo: "PERCENTUAL", percent: 10 },
            descontoMotivo: "Cliente fiel",
            confirmarAoCriar: true,
          },
        },
        `mcp:${criado.id}:desconto`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      const inicio = Date.now()
      const confirmado = await resolverAcao(assistente, preparo.acaoId, "confirmar") as { pedidoId: string }
      expect(Date.now() - inicio).toBeLessThan(4_000)
      const pedido = await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: confirmado.pedidoId } })
      expect(pedido.descontoCentavos).toBeGreaterThan(0)
    })

    const direto = Date.now()
    await criarPedido(c.tenant.id, c.ator, {
      clienteId: c.cliente.id,
      itens: [{ produtoId: c.produtoId, quantidade: 1 }],
      tipoEntrega: "RETIRADA",
      dataEntrega: "2099-05-02",
      taxaEntregaCentavos: 0,
      desconto: { tipo: "VALOR", centavos: 100 },
      descontoMotivo: "Ajuste",
      confirmarAoCriar: false,
      aceitarAvisos: true,
    })
    expect(Date.now() - direto).toBeLessThan(4_000)
  })

  it("cancela pedido no fluxo preparar → confirmar com isolamento e papéis", async () => {
    const c = await montarCenarioDeProducao("MCP Cancel A")
    const b = await criarTenantDeTeste("MCP Cancel B")
    const pedido = await c.pedido(2, 1, "PENDENTE")
    const clienteB = await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Cliente B", telefone: "+5511999990066" },
    })
    await prismaDoTenant(b.tenant.id).pedido.create({
      data: {
        tenantId: b.tenant.id,
        clienteId: clienteB.id,
        numero: pedido.numero,
        status: "PENDENTE",
        dataEntrega: paraDataDoBanco("2099-06-01"),
        subtotalCentavos: 500,
        totalCentavos: 500,
        publicToken: `tok-mcp-cancel-b-${b.tenant.id}`,
      },
    })

    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Cancelar")
    const ctx = ctxMcp(c.tenant.id, c.ator.userId, criado.id)
    const assistente = comoContextoAssistenteMcp(ctx)

    await comContextoMcp(ctx, async () => {
      const preparo = await prepararAcao(
        assistente,
        { tipo: "PEDIDO_CANCELAR", parametros: { numero: pedido.numero, motivo: "Cliente desistiu" } },
        `mcp:${criado.id}:cancel-1`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      expect((await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("PENDENTE")
      const confirmado = await resolverAcao(assistente, preparo.acaoId, "confirmar")
      expect(confirmado).toMatchObject({ status: "EXECUTADA", para: "CANCELADO", numero: pedido.numero })
    })

    expect((await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("CANCELADO")
    expect(
      (await prismaDoTenant(b.tenant.id).pedido.findFirstOrThrow({ where: { numero: pedido.numero } })).status,
    ).toBe("PENDENTE")

    await prisma.membership.updateMany({ where: { userId: c.ator.userId, tenantId: c.tenant.id }, data: { papel: "COZINHA" } })
    const outro = await c.pedido(3, 1, "PENDENTE")
    await expect(
      prepararAcao(
        { ...assistente, papel: "COZINHA" },
        { tipo: "PEDIDO_CANCELAR", parametros: { numero: outro.numero, motivo: "Sem permissão" } },
        `mcp:${criado.id}:cancel-cozinha`,
      ),
    ).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
  })

  it("pagina pedidos por cursor e filtra pagamento/clienteId", async () => {
    const c = await montarCenarioDeProducao("MCP Pagina")
    for (let i = 0; i < 16; i++) {
      await criarPedido(c.tenant.id, c.ator, {
        clienteId: c.cliente.id,
        itens: [{ produtoId: c.produtoId, quantidade: 1 }],
        tipoEntrega: "RETIRADA",
        dataEntrega: "2099-06-01",
        taxaEntregaCentavos: 0,
        confirmarAoCriar: false,
        aceitarAvisos: true,
      })
    }
    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Pagina")
    const consulta = comoContextoConsulta(ctxMcp(c.tenant.id, c.ator.userId, criado.id))
    const primeira = await consultaPedidos(consulta, { clienteId: c.cliente.id, pagamento: "PENDENTE" })
    expect(primeira.dados.itens).toHaveLength(15)
    expect(primeira.dados.proximoCursor).toBeTruthy()
    const segunda = await consultaPedidos(consulta, {
      clienteId: c.cliente.id,
      pagamento: "PENDENTE",
      cursor: primeira.dados.proximoCursor ?? undefined,
    })
    expect(segunda.dados.itens.length).toBeGreaterThan(0)
    expect(segunda.dados.itens[0]?.id).not.toBe(primeira.dados.itens[0]?.id)
  })

  it("lista de compras no MCP não grava e clientes exigem papel", async () => {
    const c = await montarCenarioDeProducao("MCP Lista RO")
    await prismaDoTenant(c.tenant.id).tenantModulo.create({
      data: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
    })
    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Lista")
    const consulta = comoContextoConsulta(ctxMcp(c.tenant.id, c.ator.userId, criado.id))
    const antes = await prismaDoTenant(c.tenant.id).listaCompras.count()
    const lista = await consultarLista(consulta, { dias: 7, incluirPendentes: false })
    expect(lista.dados.listaId).toBeNull()
    expect(await prismaDoTenant(c.tenant.id).listaCompras.count()).toBe(antes)

    await criarCliente(c.tenant.id, { nome: "Bia", telefone: "+5511999990002" })
    await expect(
      consultaClientes({ ...consulta, papel: "COZINHA" }, { busca: "Bia" }),
    ).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
  })

  it("erro MCP preserva code e auditoria registra o código", async () => {
    const a = await criarTenantDeTeste("MCP Erro")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Erro")
    const ctx = ctxMcp(a.tenant.id, a.user.id, criado.id)
    await comContextoMcp(ctx, async () => {
      const resposta = await executarTool("pratio_pedido_detalhe", async () =>
        consultaPedidoDetalhe(comoContextoConsulta(ctx), 999_999),
      )
      expect(resposta).toMatchObject({
        isError: true,
        structuredContent: { code: "NAO_ENCONTRADO" },
      })
    })
    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: a.tenant.id, entidade: "AssistenteMcp", entidadeId: criado.id },
      orderBy: { createdAt: "desc" },
    })
    expect(audit?.depois).toMatchObject({ status: "erro", codigo: "NAO_ENCONTRADO", tool: "pratio_pedido_detalhe" })
    expect(JSON.stringify(audit?.depois)).not.toMatch(/prt_mcp_/)
    expect(await prisma.auditLog.count({ where: { tenantId: a.tenant.id, entidade: "Assistente" } })).toBe(0)
  })
})
