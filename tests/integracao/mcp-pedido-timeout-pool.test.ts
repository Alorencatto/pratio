import { PrismaPg } from "@prisma/adapter-pg"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { comContextoMcp, comoContextoAssistenteMcp } from "@/lib/auth/mcp"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { PrismaClient } from "@/lib/generated/prisma/client"
import { prisma } from "@/lib/prisma"
import { conferirAgendaDoPedido } from "@/lib/services/agenda"
import { prepararAcao } from "@/lib/services/assistente/acoes"
import { criarTokenMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { urlBancoDeTeste } from "../banco-de-teste"
import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

/**
 * Reproduz o mecanismo do incidente #207: com pool max=1, abrir consultas em outro
 * client enquanto uma interactive transaction segura a única conexão leva a P2028 (~5s).
 * A correção (passar `tx` para a agenda) evita a segunda conexão.
 */
describe("RF-1307 timeout de pool na preparação MCP", () => {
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

  it("reproduz timeout de pool com max=1 sem reusar a conexão da transação", async () => {
    const adapter = new PrismaPg({
      connectionString: urlBancoDeTeste(),
      max: 1,
      connectionTimeoutMillis: 1_500,
    })
    const db = new PrismaClient({ adapter })
    try {
      let falha: unknown
      try {
        await db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT 1`
          // Segunda conexão no mesmo pool de 1 — espelha conferirAgendaDoPedido sem `tx`.
          await db.$queryRaw`SELECT 1`
          return true
        }, { timeout: 3_000 })
      } catch (erro) {
        falha = erro
      }
      expect(falha).toBeTruthy()
      const codigo = falha && typeof falha === "object" && "code" in falha ? String(falha.code) : ""
      const texto = falha instanceof Error ? falha.message : String(falha)
      // Prisma fecha a interactive transaction (P2028) ou o pg estoura connectionTimeout.
      expect(codigo === "P2028" || /timeout|Timed out|Connection terminated/i.test(texto)).toBe(true)
    } finally {
      await db.$disconnect()
    }
  }, 15_000)

  it("conclui preparar reusando a transação (agenda no mesmo tx) sem criar pedido", async () => {
    const c = await montarCenarioDeProducao("MCP Pool Fix")
    const criado = await criarTokenMcp(c.tenant.id, c.ator.userId, "DONO", "Pool Fix")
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

    await comContextoMcp(ctx, async () => {
      const inicio = Date.now()
      const preparo = await prepararAcao(
        comoContextoAssistenteMcp(ctx),
        {
          tipo: "PEDIDO_CRIAR",
          parametros: {
            clienteId: c.cliente.id,
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
            tipoEntrega: "RETIRADA",
            dataEntrega: "2099-04-01",
            taxaEntregaCentavos: 0,
            confirmarAoCriar: false,
          },
        },
        `mcp:${criado.id}:pool-ok`,
      )
      expect(Date.now() - inicio).toBeLessThan(4_000)
      expect(preparo).toMatchObject({ acaoId: expect.any(String), status: "PENDENTE" })
      expect(await prismaDoTenant(c.tenant.id).pedido.count()).toBe(0)
      expect(await prismaDoTenant(c.tenant.id).acaoAssistente.count({ where: { tipo: "PEDIDO_CRIAR" } })).toBe(1)
    })
  })

  it("agenda na mesma tx não esgota o pool (max=1)", async () => {
    const c = await montarCenarioDeProducao("MCP Agenda Tx")
    const adapter = new PrismaPg({
      connectionString: urlBancoDeTeste(),
      max: 1,
      connectionTimeoutMillis: 5_000,
    })
    const db = new PrismaClient({ adapter })
    try {
      const inicio = Date.now()
      await db.$transaction(async (tx) => {
        const avisos = await conferirAgendaDoPedido(
          c.tenant.id,
          {
            data: "2099-04-10",
            itens: [{ produtoId: c.produtoId, quantidade: 1 }],
          },
          new Date(),
          tx as unknown as Parameters<typeof conferirAgendaDoPedido>[3],
        )
        expect(Array.isArray(avisos)).toBe(true)
      }, { timeout: 5_000 })
      expect(Date.now() - inicio).toBeLessThan(4_000)
    } finally {
      await db.$disconnect()
    }
  })
})
