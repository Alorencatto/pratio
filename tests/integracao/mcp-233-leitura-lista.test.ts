import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoAssistenteMcp, comoContextoConsulta } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { hojeNoFuso, paraDataDoBanco, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { consultaCardapio, consultaComparativo } from "@/lib/services/assistente/consultas-leitura-operacao"
import { consultarLista } from "@/lib/services/assistente/listas-compras"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

describe("MCP cardápio, comparativo e gerar lista (#233)", () => {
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

  it("pratio_cardapio devolve cardápio publicado de hoje, vazio sem cardápio, e isola tenant", async () => {
    const a = await criarTenantDeTeste("MCP Cardápio A")
    const b = await criarTenantDeTeste("MCP Cardápio B")
    const dbA = prismaDoTenant(a.tenant.id)
    const hoje = hojeNoFuso("America/Sao_Paulo")

    const prodA = await dbA.produto.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Marmita Fit",
        precoVendaCentavos: 3200,
        ativo: true,
      },
    })
    await dbA.produto.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Produto Avulso",
        precoVendaCentavos: 1500,
        ativo: true,
      },
    })
    await dbA.cardapio.create({
      data: {
        tenantId: a.tenant.id,
        titulo: "Cardápio de Hoje",
        tipo: "DIA",
        dataInicio: paraDataDoBanco(hoje),
        dataFim: paraDataDoBanco(hoje),
        publicado: true,
        itens: {
          create: [{ tenantId: a.tenant.id, produtoId: prodA.id, ordem: 0 }],
        },
      },
    })

    const tokA = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Cardapio A")
    const ctxA = comoContextoConsulta({
      tokenId: tokA.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO",
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: [],
    })

    const resHoje = await consultaCardapio(ctxA)
    expect(resHoje.dados.cardapio?.titulo).toBe("Cardápio de Hoje")
    expect(resHoje.dados.itens).toHaveLength(1)
    expect(resHoje.dados.itens[0]).toMatchObject({
      produtoId: prodA.id,
      nome: "Marmita Fit",
      precoVendaCentavos: 3200,
      esgotado: false,
    })

    const outroDia = somarDias(hoje, 10)
    const resVazio = await consultaCardapio(ctxA, outroDia)
    expect(resVazio.dados.cardapio).toBeNull()
    expect(resVazio.dados.itens).toEqual([])

    const tokB = await criarTokenMcp(b.tenant.id, b.user.id, "DONO", "Cardapio B")
    const ctxB = comoContextoConsulta({
      tokenId: tokB.id,
      tenantId: b.tenant.id,
      userId: b.user.id,
      papel: "DONO",
      nomeUsuario: b.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: [],
    })
    const resB = await consultaCardapio(ctxB)
    expect(resB.dados.cardapio).toBeNull()
    expect(resB.dados.itens).toEqual([])
  })

  it("pratio_comparativo devolve preços sem gravar insumo/histórico, bloqueia cozinha e isola tenant", async () => {
    const a = await criarTenantDeTeste("MCP Comparativo A")
    const b = await criarTenantDeTeste("MCP Comparativo B")
    const dbA = prismaDoTenant(a.tenant.id)

    const insumo = await dbA.insumo.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Arroz Integral",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 800,
        custoPorUnidadeBaseCentavos: 0.8,
      },
    })
    const fonte = await prisma.mercadoFonte.create({
      data: {
        codigo: "PAGUE_MENOS",
        nome: "Pague Menos",
        cidade: "Salto",
        uf: "SP",
        endereco: "Rua Exemplo, 1",
        cep: "13320-000",
        urlBase: "https://exemplo.test",
      },
    })
    await prisma.produtoMercado.create({
      data: {
        fonteId: fonte.id,
        codigoExterno: "arroz-1",
        nome: "Arroz Integral 1kg",
        nomeNormalizado: "arroz integral 1kg",
        url: "https://exemplo.test/arroz",
        unidadeBase: "G",
        quantidadeBase: 1000,
        precoCentavos: 750,
        comparavel: true,
        coletadoEm: new Date(),
      },
    })

    const tokA = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Comp A")
    const baseCtx = {
      tokenId: tokA.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO" as const,
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: [],
    }

    const res = await consultaComparativo(comoContextoConsulta(baseCtx), { busca: "Arroz" })
    expect(res.dados.itens.length).toBeGreaterThan(0)
    expect(res.dados.itens[0]?.insumoId).toBe(insumo.id)
    expect(await dbA.insumoPrecoHistorico.count()).toBe(0)
    const insumoDepois = await dbA.insumo.findUniqueOrThrow({ where: { id: insumo.id } })
    expect(insumoDepois.embalagemPrecoCentavos).toBe(800)

    await expect(
      consultaComparativo(comoContextoConsulta({ ...baseCtx, papel: "COZINHA" }), {}),
    ).rejects.toMatchObject({ code: "SEM_PERMISSAO" })

    const tokB = await criarTokenMcp(b.tenant.id, b.user.id, "DONO", "Comp B")
    const resB = await consultaComparativo(
      comoContextoConsulta({
        tokenId: tokB.id,
        tenantId: b.tenant.id,
        userId: b.user.id,
        papel: "DONO",
        nomeUsuario: b.user.nome,
        timezone: "America/Sao_Paulo",
        origemCliente: "teste",
        escopos: ["leitura"],
        modulos: [],
      }),
      { busca: "Arroz" },
    )
    expect(resB.dados.itens).toEqual([])
  })

  it("pratio_lista_gerar prepara sem criar, confirma criando e pratio_lista_compras continua sem criar", async () => {
    const c = await montarCenarioDeProducao("MCP Lista Gerar")
    await c.pedido(0, 2, "CONFIRMADO")

    const tok = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Lista Gerar")
    const ctx = {
      tokenId: tok.id,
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
      const leituraAntes = await consultarLista(consulta, { dias: 7, incluirPendentes: false })
      expect(leituraAntes.dados.listaId).toBeNull()
      expect(await prismaDoTenant(c.tenant.id).listaCompras.count()).toBe(0)

      const preparo = await prepararAcao(
        assistente,
        { tipo: "LISTA_GERAR", parametros: { dias: 7, incluirPendentes: false, novaVersao: false } },
        `mcp:${tok.id}:lista-1`,
      )
      expect(await prismaDoTenant(c.tenant.id).listaCompras.count()).toBe(0)
      if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem acaoId")
      expect((preparo.previa as { texto: string }).texto).toContain("Criar nova versão")

      const confirmado = (await resolverAcao(assistente, preparo.acaoId, "confirmar")) as {
        status: string
        listaId: string
        criada: boolean
      }
      expect(confirmado.status).toBe("EXECUTADA")
      expect(confirmado.criada).toBe(true)
      expect(await prismaDoTenant(c.tenant.id).listaCompras.count()).toBe(1)

      const preparoAbrir = await prepararAcao(
        assistente,
        { tipo: "LISTA_GERAR", parametros: { dias: 7, incluirPendentes: false, novaVersao: false } },
        `mcp:${tok.id}:lista-2`,
      )
      if (!("acaoId" in preparoAbrir) || !preparoAbrir.acaoId) throw new Error("sem acaoId")
      expect((preparoAbrir.previa as { texto: string }).texto).toContain("Abrir a lista de compras já existente")
    })
  })
})
