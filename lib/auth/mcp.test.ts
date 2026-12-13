import { afterEach, describe, expect, it } from "vitest"

import { canalParaOrigem } from "@/lib/auth/assistente"
import {
  chatIdMcp,
  comoContextoAssistenteMcp,
  ESCOPO_ESCRITA_MCP,
  exigirEscopoEscrita,
  gerarTokenMcpEmClaro,
  origemClienteDaRequisicao,
  PREFIXO_TOKEN_MCP,
  truncarOrigemCliente,
  validarOrigemMcp,
  type ContextoMcp,
} from "@/lib/auth/mcp"
import { hashToken } from "@/lib/auth/tokens"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { ErroDeNegocio } from "@/lib/http/erros"

describe("auth MCP", () => {
  afterEach(() => {
    reiniciarEnvParaTestes()
  })

  it("gera token com prefixo e hash SHA-256 (nunca o claro no hash)", () => {
    const gerado = gerarTokenMcpEmClaro()
    expect(gerado.token.startsWith(PREFIXO_TOKEN_MCP)).toBe(true)
    expect(gerado.tokenHash).toBe(hashToken(gerado.token))
    expect(gerado.tokenHash).not.toContain(gerado.token)
    expect(gerado.prefixo).toBe(gerado.token.slice(0, 12))
  })

  it("origemCliente usa clientInfo, depois User-Agent, senão desconhecida", () => {
    const req = new Request("http://localhost/api/mcp", {
      headers: { "user-agent": "Cliente/1.0" },
    })
    expect(origemClienteDaRequisicao(req, { name: "Claude", version: "1.2" })).toBe("Claude/1.2")
    expect(origemClienteDaRequisicao(req)).toBe("Cliente/1.0")
    expect(origemClienteDaRequisicao(new Request("http://localhost/api/mcp"))).toBe("desconhecida")
  })

  it("trunca origem em 200 caracteres", () => {
    expect(truncarOrigemCliente("x".repeat(250)).length).toBe(200)
  })

  it("canal MCP mapeia para assistente_mcp", () => {
    expect(canalParaOrigem("MCP")).toBe("assistente_mcp")
  })

  it("em produção ignora Origin de clientes MCP remotos", () => {
    process.env.APP_URL = "https://pratio.vercel.app"
    reiniciarEnvParaTestes()
    const req = new Request("https://pratio.vercel.app/api/mcp", {
      headers: { origin: "https://chatgpt.com" },
    })
    expect(() => validarOrigemMcp(req)).not.toThrow()
  })

  it("em localhost rejeita Origin estranha", () => {
    process.env.APP_URL = "http://localhost:3000"
    reiniciarEnvParaTestes()
    const req = new Request("http://localhost:3000/api/mcp", {
      headers: { origin: "https://evil.example" },
    })
    expect(() => validarOrigemMcp(req)).toThrow(ErroDeNegocio)
  })

  it("monta contexto sintético de escrita e exige escopo escrita", () => {
    const ctx: ContextoMcp = {
      tokenId: "tok_1",
      tenantId: "t1",
      userId: "u1",
      papel: "DONO",
      nomeUsuario: "Ana",
      timezone: "America/Sao_Paulo",
      origemCliente: "teste",
      escopos: ["leitura", ESCOPO_ESCRITA_MCP],
    }
    expect(comoContextoAssistenteMcp(ctx)).toMatchObject({
      canal: "MCP",
      vinculoId: "tok_1",
      usuarioCanal: "tok_1",
      chatId: chatIdMcp("tok_1"),
      tokenId: "tok_1",
    })
    expect(() => exigirEscopoEscrita(ctx)).not.toThrow()
    expect(() => exigirEscopoEscrita({ ...ctx, escopos: ["leitura"] })).toThrow(ErroDeNegocio)
  })
})
