import { afterEach, describe, expect, it } from "vitest"

import { canalParaOrigem } from "@/lib/auth/assistente"
import {
  chatIdMcp,
  comoContextoAssistenteMcp,
  comoContextoConsulta,
  ESCOPO_ESCRITA_MCP,
  exigirEscopoEscrita,
  gerarTokenMcpEmClaro,
  lerClientInfoDoCorpo,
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

  it("lê clientInfo do corpo initialize sem consumir a requisição original", async () => {
    const req = new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "fallback" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { clientInfo: { name: "Claude", version: "4.0" }, protocolVersion: "2024-11-05" },
      }),
    })
    const info = await lerClientInfoDoCorpo(req)
    expect(info).toEqual({ name: "Claude", version: "4.0" })
    // Clone não consome o original: ainda dá para ler o body.
    const corpo = await req.json()
    expect(corpo.method).toBe("initialize")
    expect(await lerClientInfoDoCorpo(new Request("http://localhost/api/mcp", { method: "GET" }))).toBeNull()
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
      modulos: ["FINANCEIRO", "ESTOQUE"],
    }
    expect(comoContextoAssistenteMcp(ctx)).toMatchObject({
      canal: "MCP",
      vinculoId: "tok_1",
      usuarioCanal: "tok_1",
      chatId: chatIdMcp("tok_1"),
      tokenId: "tok_1",
      modulos: ["FINANCEIRO", "ESTOQUE"],
    })
    expect(() => exigirEscopoEscrita(ctx)).not.toThrow()
    expect(() => exigirEscopoEscrita({ ...ctx, escopos: ["leitura"] })).toThrow(ErroDeNegocio)
    expect(comoContextoConsulta(ctx).modulos).toEqual(["FINANCEIRO", "ESTOQUE"])
  })
})
