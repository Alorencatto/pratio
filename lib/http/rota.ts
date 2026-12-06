import { obterContexto } from "@/lib/auth/contexto"
import { COOKIE_SUPORTE } from "@/lib/auth/cookies"
import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"
import { ZodError } from "zod"

import { verificarOrigem } from "@/lib/auth/csrf"
import { limitar, type RegraDeLimite } from "@/lib/auth/rate-limit"

import { ErroDeNegocio } from "./erros"

export interface ContextoDaRota<P extends Record<string, string> = Record<string, string>> {
  request: Request
  /** Corpo JSON já lido (ou `undefined` quando não há corpo). */
  corpo: unknown
  ip: string
  /** Segmentos dinâmicos da URL (ex.: `id` em `/api/v1/insumos/[id]`). Vazio quando a rota não tem. */
  params: P
}

interface OpcoesDaRota {
  corpo?: "multipart"
  /** Exige Origin igual ao APP_URL (proteção CSRF). Padrão: verdadeiro para métodos que alteram estado. */
  csrf?: boolean
  limite?: { nome: string; regra: RegraDeLimite; chave?: (ctx: ContextoDaRota) => string }
}

export function ipDaRequisicao(request: Request): string {
  const encaminhado = request.headers.get("x-forwarded-for")
  return encaminhado?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local"
}

export function respostaDeErro(erro: ErroDeNegocio): NextResponse {
  return NextResponse.json(
    { error: erro.message, code: erro.code, ...(erro.details ? { details: erro.details } : {}) },
    { status: erro.status, headers: erro.headers },
  )
}

/**
 * Envolve um handler de `app/api/**`: CSRF, rate limit, JSON, validação Zod e erros no formato
 * `{ error, code, details }`. Falha inesperada vai ao Sentry e retorna 500 sem stack (seção 11.1).
 */
export function rota<P extends Record<string, string> = Record<string, string>>(
  handler: (ctx: ContextoDaRota<P>) => Promise<Response>,
  opcoes: OpcoesDaRota = {},
): (request: Request, contextoDaUrl: { params: Promise<P> }) => Promise<Response> {
  return async (request, contextoDaUrl) => {
    try {
      const muda = !["GET", "HEAD", "OPTIONS"].includes(request.method)
      if (opcoes.csrf ?? muda) verificarOrigem(request)
      if (muda && request.headers.get("cookie")?.includes(`${COOKIE_SUPORTE}=`)) {
        const caminho = new URL(request.url).pathname
        if (caminho.startsWith("/api/v1/") && !caminho.startsWith("/api/v1/plataforma/") && (await obterContexto())?.suporte) {
          throw new ErroDeNegocio(403, "SUPORTE_SOMENTE_LEITURA", "A sessão de suporte permite apenas consultar o negócio.")
        }
      }

      const ip = ipDaRequisicao(request)
      let corpo: unknown
      if (muda && opcoes.corpo !== "multipart") {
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
      const ctx: ContextoDaRota<P> = { request, corpo, ip, params }

      if (opcoes.limite) {
        const chave = opcoes.limite.chave?.(ctx) ?? ip
        const resultado = limitar(`${opcoes.limite.nome}:${chave}`, opcoes.limite.regra)
        if (!resultado.ok) {
          throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
            headers: { "Retry-After": String(resultado.retryAfterSegundos) },
          })
        }
      }
      return await handler(ctx)
    } catch (erro) {
      if (erro instanceof ErroDeNegocio) return respostaDeErro(erro)
      // Sinais internos do Next (uso dinâmico no build, redirecionamento) têm `digest` e precisam chegar ao framework.
      if (typeof erro === "object" && erro !== null && "digest" in erro) throw erro
      // Duck-type: cópias duplicadas do Zod no bundle quebram `instanceof ZodError`.
      const issues =
        erro instanceof ZodError
          ? erro.issues
          : erro && typeof erro === "object" && "name" in erro && (erro as { name: string }).name === "ZodError" &&
              "issues" in erro && Array.isArray((erro as { issues: unknown }).issues)
            ? (erro as ZodError).issues
            : null
      if (issues) {
        return NextResponse.json(
          {
            error: "Dados inválidos.",
            code: "VALIDACAO",
            details: issues.map((i) => ({ campo: i.path.join("."), mensagem: i.message })),
          },
          { status: 422 },
        )
      }
      Sentry.captureException(erro)
      console.warn(
        "Falha inesperada na rota",
        erro instanceof Error ? `${erro.name}: ${erro.message}` : "desconhecido",
      )
      return NextResponse.json({ error: "Erro inesperado. Tente novamente.", code: "ERRO_INTERNO" }, { status: 500 })
    }
  }
}
