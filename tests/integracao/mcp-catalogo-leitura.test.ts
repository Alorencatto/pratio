import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { autenticarRequisicaoMcp, comContextoMcp, comoContextoConsulta } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { type ISODateString } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import {
  consultaCmv,
  consultaEstoqueProdutos,
  consultaFechamento,
  consultaNutricao,
  consultaReceita,
  consultaReceitas,
} from "@/lib/services/assistente/consultas-leitura-catalogo"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("MCP · catálogo de leitura expandida (#213)", () => {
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

  it("autenticação MCP carrega só os módulos ativos do tenant", async () => {
    const a = await criarTenantDeTeste("MCP Modulos")
    await prisma.tenantModulo.create({ data: { tenantId: a.tenant.id, modulo: "FINANCEIRO", ativo: true } })
    await prisma.tenantModulo.create({ data: { tenantId: a.tenant.id, modulo: "ESTOQUE", ativo: false } })
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Modulos")
    const ctx = await autenticarRequisicaoMcp(
      new Request("http://localhost/api/mcp", { headers: { authorization: `Bearer ${criado.token}` } }),
    )
    expect(ctx.modulos).toEqual(["FINANCEIRO"])
    expect(ctx.tenantId).toBe(a.tenant.id)
  })

  it("catálogo expandido isola tenant, omite custo sem verCusto e recusa módulo desligado", async () => {
    const a = await criarTenantDeTeste("MCP Cat A")
    const b = await criarTenantDeTeste("MCP Cat B")
    await prisma.tenantModulo.createMany({
      data: [
        { tenantId: a.tenant.id, modulo: "FINANCEIRO", ativo: true },
        { tenantId: a.tenant.id, modulo: "ESTOQUE", ativo: true },
        { tenantId: a.tenant.id, modulo: "NUTRICAO", ativo: true },
        { tenantId: b.tenant.id, modulo: "FINANCEIRO", ativo: true },
        { tenantId: b.tenant.id, modulo: "ESTOQUE", ativo: true },
      ],
    })
    const receitaB = await prismaDoTenant(b.tenant.id).receita.create({
      data: {
        tenantId: b.tenant.id,
        nome: "Receita só B",
        rendimentoQtde: 100,
        rendimentoUnidade: "G",
        custoTotalCentavos: 1234,
        custoPorRendimentoCentavos: 12.34,
      },
    })
    const receitaA = await prismaDoTenant(a.tenant.id).receita.create({
      data: {
        tenantId: a.tenant.id,
        nome: "Receita A",
        rendimentoQtde: 100,
        rendimentoUnidade: "G",
        custoTotalCentavos: 500,
        custoPorRendimentoCentavos: 5,
      },
    })
    await prismaDoTenant(b.tenant.id).produto.create({
      data: { tenantId: b.tenant.id, nome: "Produto só B", precoVendaCentavos: 1000 },
    })

    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Catalogo")
    const ctxDono = {
      tokenId: criado.id,
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO" as const,
      nomeUsuario: a.user.nome,
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura"],
      modulos: ["FINANCEIRO", "ESTOQUE", "NUTRICAO"] as const,
    }
    const ctxCozinha = { ...ctxDono, papel: "COZINHA" as const }
    const periodo = { de: "2026-12-01" as ISODateString, ate: "2026-12-12" as ISODateString }

    await comContextoMcp({ ...ctxDono, modulos: [...ctxDono.modulos] }, async () => {
      const consultaDono = comoContextoConsulta({ ...ctxDono, modulos: [...ctxDono.modulos] })
      const receitas = await consultaReceitas(consultaDono, { busca: "Receita só B" })
      expect(receitas.dados.itens).toHaveLength(0)
      await expect(consultaReceita(consultaDono, receitaB.id)).rejects.toMatchObject({ code: "NAO_ENCONTRADO" })

      const propria = await consultaReceita(consultaDono, receitaA.id)
      expect(propria.dados.custoTotalCentavos).toBe(500)

      const estoque = await consultaEstoqueProdutos(consultaDono, { busca: "Produto só B" })
      expect(estoque.dados.itens).toHaveLength(0)

      const fechamento = await consultaFechamento(consultaDono, periodo)
      expect(fechamento.dados.periodo).toEqual(periodo)
    })

    await expect(
      consultaReceita(comoContextoConsulta({ ...ctxCozinha, modulos: [...ctxCozinha.modulos] }), receitaA.id),
    ).resolves.toMatchObject({ dados: { custoTotalCentavos: null, custoPorRendimentoCentavos: null } })

    const listaCozinha = await consultaReceitas(
      comoContextoConsulta({ ...ctxCozinha, modulos: [...ctxCozinha.modulos] }),
      {},
    )
    expect(listaCozinha.dados.itens[0]?.custoPorRendimentoCentavos).toBeNull()

    const semModulo = comoContextoConsulta({ ...ctxDono, modulos: [] })
    await expect(consultaFechamento(semModulo, periodo)).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
    await expect(consultaCmv(semModulo, periodo)).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
    await expect(consultaEstoqueProdutos(semModulo, {})).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
    await expect(consultaNutricao(semModulo, { id: receitaA.id, tipo: "receita" })).rejects.toMatchObject({
      code: "SEM_PERMISSAO",
    })
  })
})
