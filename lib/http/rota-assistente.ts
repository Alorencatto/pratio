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

/**
 * Rotas server-to-server do assistente: sem CSRF, com segredo + vínculo resolvido no Pratio.
 */
export function rotaAssistente<P extends Record<string, string> = Record<string, string>>(handler: HandlerComVinculo<P>, opcoes: { atualizarChat?: boolean } = {}) {
  return rota<P>(async (ctx) => {
    const assistente = await exigirContextoDoAssistente(ctx.request, opcoes)
    return handler({ ...ctx, assistente })
  }, { csrf: false })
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
