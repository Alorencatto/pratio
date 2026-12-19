import * as Sentry from "@sentry/nextjs"
import { createMcpHandler } from "mcp-handler"
import { NextResponse } from "next/server"

import {
  aplicarRateLimitMcp,
  autenticarRequisicaoMcp,
  auditarChamadaMcp,
  comContextoMcp,
  marcarUsoDoTokenMcp,
  tentarContextoMcp,
  validarOrigemMcp,
} from "@/lib/auth/mcp"
import { ErroDeNegocio } from "@/lib/http/erros"
import { respostaDeErro } from "@/lib/http/rota"
import { registrarToolsMcp } from "@/lib/mcp/tools"

const mcp = createMcpHandler(
  (server) => {
    registrarToolsMcp(server)
  },
  {
    serverInfo: { name: "pratio", version: "1.0.0" },
    instructions:
      "Servidor MCP do Pratio: consultas e escrita confirmada (preparar → confirmar) da operação do negócio autenticado pelo token. Datas em AAAA-MM-DD no fuso do tenant. pratio_acao_cancelar descarta só uma prévia pendente; para cancelar um pedido use pratio_pedido_cancelar.",
    onEvent: (event) => {
      if (event.type !== "REQUEST_COMPLETED") return
      // tools/call é auditado em lib/mcp/tools
      if (event.method === "tools/call") return
      const ctx = tentarContextoMcp()
      if (!ctx) return
      void auditarChamadaMcp({
        ctx,
        tool: event.method,
        duracaoMs: event.duration ?? 0,
        status: event.status === "success" ? "sucesso" : "erro",
      })
    },
  },
)

async function tratar(request: Request): Promise<Response> {
  try {
    validarOrigemMcp(request)
    await aplicarRateLimitMcp(request)
    const ctx = await autenticarRequisicaoMcp(request)
    await aplicarRateLimitMcp(request, ctx.tokenId)
    await marcarUsoDoTokenMcp(ctx.tokenId, ctx.tenantId, ctx.origemCliente)

    return await comContextoMcp(ctx, () => mcp(request))
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) {
      if (erro.status === 401) {
        return NextResponse.json(
          { error: erro.message, code: erro.code },
          {
            status: 401,
            headers: { "WWW-Authenticate": "Bearer", ...(erro.headers ?? {}) },
          },
        )
      }
      // 403/429 (Retry-After) e demais erros de negócio no formato padrão.
      return respostaDeErro(erro)
    }
    Sentry.captureException(erro)
    return NextResponse.json(
      { error: "Erro interno. Tente de novo em instantes.", code: "ERRO_INTERNO" },
      { status: 500 },
    )
  }
}

export async function GET(request: Request) {
  return tratar(request)
}

export async function POST(request: Request) {
  return tratar(request)
}

export async function DELETE() {
  return new NextResponse(null, { status: 405 })
}
