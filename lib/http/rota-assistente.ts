import { NextResponse } from "next/server"

import {
  aplicarRateLimitDoAssistente,
  exigirContextoDoAssistente,
  exigirSegredoDoAssistente,
  lerIdentidadeDoCanal,
  type ContextoAssistente,
} from "@/lib/auth/assistente"
import { rota, type ContextoDaRota } from "@/lib/http/rota"

type HandlerComVinculo<P extends Record<string, string>> = (ctx: ContextoDaRota<P> & { assistente: ContextoAssistente }) => Promise<Response>
type HandlerSoSegredo = (ctx: ContextoDaRota) => Promise<Response>

type OpcoesRotaAssistente = {
  atualizarChat?: boolean
  corpo?: "multipart"
}

/**
 * Rotas server-to-server do assistente: sem CSRF, com segredo + vínculo resolvido no Pratio.
 */
export function rotaAssistente<P extends Record<string, string> = Record<string, string>>(
  handler: HandlerComVinculo<P>,
  opcoes: OpcoesRotaAssistente = {},
) {
  const { atualizarChat, ...opcoesDaRota } = opcoes
  return rota<P>(async (ctx) => {
    const assistente = await exigirContextoDoAssistente(ctx.request, { atualizarChat })
    return handler({ ...ctx, assistente })
  }, { csrf: false, ...opcoesDaRota })
}

/** POST /vinculos e GET /resumos-diarios: só o segredo (ainda sem vínculo, ou agregação cross-tenant). */
export function rotaAssistenteComSegredo(handler: HandlerSoSegredo) {
  return rota(async (ctx) => {
    exigirSegredoDoAssistente(ctx.request)
    const identidade = (() => {
      try {
        return lerIdentidadeDoCanal(ctx.request)
      } catch {
        return undefined
      }
    })()
    aplicarRateLimitDoAssistente(ctx.request, identidade)
    return handler(ctx)
  }, { csrf: false })
}

export function jsonAssistente(corpo: unknown, status = 200) {
  return NextResponse.json(corpo, { status })
}
