import { NextResponse } from "next/server"

import { gravarCookiesDeSessao, lerCookieRefresh, limparCookiesDeSessao } from "@/lib/auth/cookies"
import { LIMITES } from "@/lib/auth/rate-limit"
import { renovarSessao } from "@/lib/auth/sessao"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"

/** Rotaciona o refresh token e emite novo access token (cliente que perdeu o acesso com a aba aberta). */
export const POST = rota(
  async () => {
    const atual = await lerCookieRefresh()
    const tokens = atual ? await renovarSessao(atual) : null
    if (!tokens) {
      await limparCookiesDeSessao()
      throw naoAutenticado()
    }
    await gravarCookiesDeSessao(tokens.acesso, tokens.refresh)
    return NextResponse.json({ ok: true })
  },
  { limite: { nome: "refresh", regra: LIMITES.refresh } },
)
