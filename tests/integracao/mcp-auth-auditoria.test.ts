import { hashSync } from "bcryptjs"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { POST as POST_MCP } from "@/app/api/mcp/route"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import {
  criarTokenMcp,
  listarTokensMcp,
  revogarTokenMcp,
} from "@/lib/services/plataforma/assistente-tokens-mcp"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { chamadaMcp } from "./mcp-ajudantes"

describe("MCP auth e auditoria (#187)", () => {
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

  it("token revogado recebe 401 e grava AuditLog nao_autorizado", async () => {
    const a = await criarTenantDeTeste("MCP Revogado")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Revogar")
    await revogarTokenMcp(a.tenant.id, a.user.id, "DONO", criado.id)

    const resposta = await chamadaMcp(criado.token, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })
    expect(resposta.status).toBe(401)
    expect(resposta.headers.get("www-authenticate")).toMatch(/Bearer/i)

    const audit = await prisma.auditLog.findFirst({
      where: {
        tenantId: a.tenant.id,
        entidade: "AssistenteMcp",
        entidadeId: criado.id,
      },
      orderBy: { createdAt: "desc" },
    })
    expect(audit).toBeTruthy()
    expect(audit?.acao).toBe("CONSULTAR")
    expect(audit?.depois).toMatchObject({
      tokenId: criado.id,
      canal: "MCP",
      origem: "assistente_mcp",
      status: "nao_autorizado",
    })
  })

  it("token desconhecido recebe 401 sem AuditLog de tenant", async () => {
    const a = await criarTenantDeTeste("MCP Desconhecido")
    const antes = await prisma.auditLog.count({
      where: { tenantId: a.tenant.id, entidade: "AssistenteMcp" },
    })
    const resposta = await chamadaMcp("prt_mcp_token-inexistente-com-mais-de-32bytes-xx", {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })
    expect(resposta.status).toBe(401)
    const depois = await prisma.auditLog.count({
      where: { tenantId: a.tenant.id, entidade: "AssistenteMcp" },
    })
    expect(depois).toBe(antes)
  })

  it("Cozinha não lista nem cria tokens MCP", async () => {
    const a = await criarTenantDeTeste("MCP Papel")
    await expect(listarTokensMcp(a.tenant.id, a.user.id, "COZINHA")).rejects.toMatchObject({
      code: "SEM_PERMISSAO",
      status: 403,
    })
    await expect(criarTokenMcp(a.tenant.id, a.user.id, "COZINHA", "Negado")).rejects.toMatchObject({
      code: "SEM_PERMISSAO",
      status: 403,
    })
  })

  it("Gerente só vê e revoga os próprios tokens", async () => {
    const a = await criarTenantDeTeste("MCP Gerente")
    const gerente = await prisma.user.create({
      data: {
        email: `gerente-${Date.now()}@teste.local`,
        nome: "Gerente MCP",
        passwordHash: hashSync("senha-de-teste-123", 4),
        emailVerifiedAt: new Date(),
      },
    })
    await prisma.membership.create({
      data: { userId: gerente.id, tenantId: a.tenant.id, papel: "GERENTE" },
    })

    const doDono = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Token do Dono")
    const doGerente = await criarTokenMcp(a.tenant.id, gerente.id, "GERENTE", "Token do Gerente")

    const listaGerente = await listarTokensMcp(a.tenant.id, gerente.id, "GERENTE")
    expect(listaGerente.itens.map((t) => t.id)).toEqual([doGerente.id])

    await expect(revogarTokenMcp(a.tenant.id, gerente.id, "GERENTE", doDono.id)).rejects.toMatchObject({
      code: "NAO_ENCONTRADO",
    })

    const listaDono = await listarTokensMcp(a.tenant.id, a.user.id, "DONO")
    expect(listaDono.itens.map((t) => t.id).sort()).toEqual([doDono.id, doGerente.id].sort())
  })

  it("initialize com clientInfo atualiza uso e audita origem", async () => {
    const a = await criarTenantDeTeste("MCP Audit")
    const criado = await criarTokenMcp(a.tenant.id, a.user.id, "DONO", "Claude Audit")

    const init = await POST_MCP(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: `Bearer ${criado.token}`,
          "user-agent": "UserAgent/9",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: { name: "ClaudeDesktop", version: "1.0.0" },
          },
        }),
      }),
    )
    expect(init.status).toBeLessThan(500)

    const tokenAtualizado = await prisma.tokenAssistente.findUniqueOrThrow({ where: { id: criado.id } })
    expect(tokenAtualizado.ultimoUsoEm).toBeTruthy()
    expect(tokenAtualizado.ultimaOrigemCliente).toBe("ClaudeDesktop/1.0.0")

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: a.tenant.id, entidade: "AssistenteMcp", entidadeId: criado.id },
      orderBy: { createdAt: "desc" },
    })
    expect(audit?.depois).toMatchObject({
      tokenId: criado.id,
      canal: "MCP",
      origem: "assistente_mcp",
      origemCliente: "ClaudeDesktop/1.0.0",
      tool: "initialize",
    })
    expect(["sucesso", "erro"]).toContain((audit?.depois as { status?: string })?.status)
  })
})
