import { randomUUID } from "node:crypto"

import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"
import { ZodError } from "zod"

import { verificarOrigem } from "@/lib/auth/csrf"
import { limitar, type RegraDeLimite } from "@/lib/auth/rate-limit"
import { logWarn } from "@/lib/observabilidade/logger"

import { ErroDeNegocio } from "./erros"

export interface ContextoDaRota<P extends Record<string, string> = Record<string, string>> {
  request: Request
  /** Corpo JSON já lido (ou `undefined` quando não há corpo). */
  corpo: unknown
  ip: string
  /** Identificador de correlação da requisição (propagado em `x-request-id`). */
  requestId: string
  /** Segmentos dinâmicos da URL (ex.: `id` em `/api/v1/insumos/[id]`). Vazio quando a rota não tem. */
  params: P
}

interface OpcoesDaRota {
  /** Exige Origin igual ao APP_URL (proteção CSRF). Padrão: verdadeiro para métodos que alteram estado. */
  csrf?: boolean
  limite?: { nome: string; regra: RegraDeLimite; chave?: (ctx: ContextoDaRota) => string }
}

export function ipDaRequisicao(request: Request): string {
  const encaminhado = request.headers.get("x-forwarded-for")
  return encaminhado?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local"
}

export function respostaDeErro(erro: ErroDeNegocio, requestId?: string): NextResponse {
  const headers = new Headers(erro.headers)
  if (requestId) headers.set("x-request-id", requestId)
  return NextResponse.json(
    { error: erro.message, code: erro.code, ...(erro.details ? { details: erro.details } : {}) },
    { status: erro.status, headers },
  )
}

function anexarRequestId(resposta: Response, requestId: string): Response {
  try {
    resposta.headers.set("x-request-id", requestId)
    return resposta
  } catch {
    const headers = new Headers(resposta.headers)
    headers.set("x-request-id", requestId)
    return new Response(resposta.body, {
      status: resposta.status,
      statusText: resposta.statusText,
      headers,
    })
  }
}

/**
 * Envolve um handler de `app/api/**`: correlação (`x-request-id`), CSRF, rate limit, JSON,
 * validação Zod e erros no formato `{ error, code, details }`. Falha inesperada vai ao Sentry
 * sem PII e retorna 500 sem stack (seção 11.1, #28, #29).
 */
export function rota<P extends Record<string, string> = Record<string, string>>(
  handler: (ctx: ContextoDaRota<P>) => Promise<Response>,
  opcoes: OpcoesDaRota = {},
): (request: Request, contextoDaUrl: { params: Promise<P> }) => Promise<Response> {
  return async (request, contextoDaUrl) => {
    const requestId = request.headers.get("x-request-id")?.slice(0, 64) || randomUUID()
    const inicio = Date.now()
    try {
      const muda = !["GET", "HEAD", "OPTIONS"].includes(request.method)
      if (opcoes.csrf ?? muda) verificarOrigem(request)

      const ip = ipDaRequisicao(request)
      let corpo: unknown
      if (muda) {
        const texto = await request.text()
        if (texto) {
          try {
            corpo = JSON.parse(texto)
          } catch {
            throw new ErroDeNegocio(400, "JSON_INVALIDO", "O corpo da requisição não é um JSON válido.")
          }
        }
      }
      const params = await contextoDaUrl.params
      const ctx: ContextoDaRota<P> = { request, corpo, ip, requestId, params }

      if (opcoes.limite) {
        const chave = opcoes.limite.chave?.(ctx) ?? ip
        const resultado = limitar(`${opcoes.limite.nome}:${chave}`, opcoes.limite.regra)
        if (!resultado.ok) {
          throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
            headers: { "Retry-After": String(resultado.retryAfterSegundos) },
          })
        }
      }
      const resposta = await handler(ctx)
      return anexarRequestId(resposta, requestId)
    } catch (erro) {
      if (erro instanceof ErroDeNegocio) return respostaDeErro(erro, requestId)
      // Sinais internos do Next (uso dinâmico no build, redirecionamento) têm `digest` e precisam chegar ao framework.
      if (typeof erro === "object" && erro !== null && "digest" in erro) throw erro
      if (erro instanceof ZodError) {
        return NextResponse.json(
          {
            error: "Dados inválidos.",
            code: "VALIDACAO",
            details: erro.issues.map((i) => ({ campo: i.path.join("."), mensagem: i.message })),
          },
          { status: 422, headers: { "x-request-id": requestId } },
        )
      }
      const caminho = new URL(request.url).pathname
      Sentry.captureException(erro, {
        tags: { requestId, operacao: `${request.method} ${caminho}` },
      })
      logWarn("api.erro_interno", {
        requestId,
        metodo: request.method,
        caminho,
        duracaoMs: Date.now() - inicio,
        erroNome: erro instanceof Error ? erro.name : "desconhecido",
      })
      return NextResponse.json(
        { error: "Erro inesperado. Tente novamente.", code: "ERRO_INTERNO" },
        { status: 500, headers: { "x-request-id": requestId } },
      )
    }
  }
}
