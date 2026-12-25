import * as Sentry from "@sentry/nextjs"
import { createMcpHandler } from "mcp-handler"
import { NextResponse } from "next/server"

import {
  aplicarRateLimitMcp,
  autenticarRequisicaoMcp,
  auditarChamadaMcp,
  comContextoMcp,
  ESCOPO_ESCRITA_MCP,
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

async function ehListagemDeTools(request: Request): Promise<boolean> {
  if (request.method !== "POST") return false
  try {
    const corpo = (await request.clone().json()) as { method?: string } | Array<{ method?: string }>
    if (Array.isArray(corpo)) return corpo.some((item) => item?.method === "tools/list")
    return corpo?.method === "tools/list"
  } catch {
    return false
  }
}

async function tratar(request: Request): Promise<Response> {
  try {
    validarOrigemMcp(request)
    await aplicarRateLimitMcp(request)
    const ctx = await autenticarRequisicaoMcp(request)
    await aplicarRateLimitMcp(request, ctx.tokenId)
    await marcarUsoDoTokenMcp(ctx.tokenId, ctx.tenantId, ctx.origemCliente)

    const omitirEscritaNaListagem =
      !ctx.escopos.includes(ESCOPO_ESCRITA_MCP) && (await ehListagemDeTools(request))

    return await comContextoMcp({ ...ctx, omitirEscritaNaListagem }, () => mcp(request))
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
