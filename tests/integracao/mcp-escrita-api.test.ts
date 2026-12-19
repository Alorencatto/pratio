import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import {
  comContextoMcp,
  comoContextoAssistenteMcp,
  comoContextoConsulta,
  exigirEscopoEscrita,
} from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { ErroDeNegocio } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { lerCompraPorItens } from "@/lib/services/assistente/compras-leitura"
import { consultaClientes, consultaProdutos } from "@/lib/services/assistente/consultas-catalogo"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

describe("API MCP escrita (RF-1303, RF-1305, RF-1307)", () => {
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

  it("prepara e confirma status via contexto MCP sem vazar pedido do tenant B", async () => {
    const c = await montarCenarioDeProducao("MCP Status A")
    const b = await criarTenantDeTeste("MCP Status B")
    const pedido = await c.pedido(0, 1, "EM_PRODUCAO")
    const clienteB = await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Cliente B", telefone: "+5511999990088" },
    })
    await prismaDoTenant(b.tenant.id).pedido.create({
      data: {
        tenantId: b.tenant.id,
        clienteId: clienteB.id,
        numero: pedido.numero,
        status: "CONFIRMADO",
        dataEntrega: paraDataDoBanco("2026-12-12"),
        subtotalCentavos: 500,
        totalCentavos: 500,
        publicToken: `tok-mcp-b-${b.tenant.id}`,
      },
    })

    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Escrita A")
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
      exigirEscopoEscrita(ctx)
      const preparo = await prepararAcao(
        assistente,
        { tipo: "PEDIDO_MUDAR_STATUS", parametros: { numero: pedido.numero, status: "PRONTO" } },
        `mcp:${criado.id}:status-1`,
      )
      expect(preparo).toMatchObject({ acaoId: expect.any(String) })
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      const confirmado = await resolverAcao(assistente, preparo.acaoId, "confirmar")
      expect(confirmado).toMatchObject({ status: "EXECUTADA", numero: pedido.numero })
    })

    expect((await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: pedido.id } })).status).toBe("PRONTO")
    expect(
      (await prismaDoTenant(b.tenant.id).pedido.findFirstOrThrow({ where: { numero: pedido.numero } })).status,
    ).toBe("CONFIRMADO")

    expect(() => exigirEscopoEscrita({ ...ctx, escopos: ["leitura"] })).toThrow(ErroDeNegocio)
  })

  it("compra ler itens → preparar → confirmar no tenant A via MCP", async () => {
    const a = await criarTenantDeTeste("MCP Compra A")
    const db = prismaDoTenant(a.tenant.id)
    await db.tenantModulo.create({ data: { tenantId: a.tenant.id, modulo: "ESTOQUE", ativo: true } })
    const frango = await db.insumo.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Frango",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 1800,
        custoPorUnidadeBaseCentavos: 1.8,
      },
    })
    await db.apelidoInsumo.create({
      data: {
        tenantId: a.tenant.id,
        insumoId: frango.id,
        textoNormalizado: normalizarTextoDeCorrespondencia("FILE PEITO FGO KG"),
        escopoFornecedor: "",
      },
    })

    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Compra MCP")
    const ctx = {
      tokenId: criado.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO" as const,
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura", "escrita"],
      modulos: [],
    }
    const assistente = comoContextoAssistenteMcp(ctx)

    await comContextoMcp(ctx, async () => {
      const leitura = await lerCompraPorItens(assistente, {
        estabelecimento: "Atacado MCP",
        data: "2026-12-12",
        itens: [
          {
            descricao: "FILE PEITO FGO KG",
            quantidade: 2,
            unidade: "KG",
            precoTotalCentavos: 3600,
            embalagemQuantidade: null,
            embalagemUnidade: null,
          },
        ],
      })
      expect(leitura.dados.casados).toHaveLength(1)
      const preparo = await prepararAcao(
        assistente,
        { tipo: "COMPRA_REGISTRAR", parametros: { rascunhoId: leitura.dados.rascunhoId } },
        `mcp:${criado.id}:compra-1`,
      )
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")
      const confirmado = await resolverAcao(assistente, preparo.acaoId, "confirmar") as { compraId: string }
      const compra = await db.compra.findFirstOrThrow({ where: { id: confirmado.compraId } })
      expect(compra.status).toBe("LANCADA")
      expect(compra.totalCentavos).toBe(3600)
    })
  })

  it("busca clientes/produtos não vaza tenant B; criar pedido prepare+confirma só no A", async () => {
    const c = await montarCenarioDeProducao("MCP Criar A")
    const b = await criarTenantDeTeste("MCP Criar B")
    await prismaDoTenant(b.tenant.id).cliente.create({
      data: { tenantId: b.tenant.id, nome: "Só no B", telefone: "+5511999990077" },
    })

    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Criar MCP")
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
    const consulta = comoContextoConsulta(ctx)

    await comContextoMcp(ctx, async () => {
      const clientes = await consultaClientes(consulta, { busca: "Só no B" })
      expect(clientes.dados.itens).toHaveLength(0)
      const produtos = await consultaProdutos(consulta, { busca: "Pão" })
      expect(produtos.dados.itens.some((p) => p.id === c.produtoId)).toBe(true)

      const preparo = await prepararAcao(
        assistente,
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-01-15",
            taxaEntregaCentavos: 0,
            confirmarAoCriar: false,
          },
        },
        `mcp:${criado.id}:criar-1`,
      )
      expect(preparo).toMatchObject({ acaoId: expect.any(String) })
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")

      const cancelado = await prepararAcao(
        assistente,
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 3 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-01-16",
            taxaEntregaCentavos: 0,
            confirmarAoCriar: false,
          },
        },
        `mcp:${criado.id}:criar-cancel`,
      )
      if (!("acaoId" in cancelado) || !cancelado.acaoId) throw new Error("sem ação cancel")
      await resolverAcao(assistente, cancelado.acaoId, "cancelar")
      expect(await prismaDoTenant(c.tenant.id).pedido.count({ where: { dataEntrega: paraDataDoBanco("2099-01-16") } })).toBe(0)

      const confirmado = await resolverAcao(assistente, preparo.acaoId, "confirmar") as {
        status: string
        numero: number
        pedidoId: string
      }
      expect(confirmado.status).toBe("EXECUTADA")
      const pedido = await prismaDoTenant(c.tenant.id).pedido.findUniqueOrThrow({ where: { id: confirmado.pedidoId } })
      expect(pedido.status).toBe("PENDENTE")
      expect(pedido.clienteId).toBe(c.cliente.id)
      await expect(resolverAcao(assistente, preparo.acaoId, "desfazer")).rejects.toMatchObject({
        code: "ACAO_SEM_DESFAZER",
      })
    })

    expect(() => exigirEscopoEscrita({ ...ctx, escopos: ["leitura"] })).toThrow(ErroDeNegocio)
  })
})
