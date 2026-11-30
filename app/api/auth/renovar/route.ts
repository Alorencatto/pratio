import { NextResponse } from "next/server"

import { gravarCookiesDeSessao, lerCookieRefresh, limparCookiesDeSessao } from "@/lib/auth/cookies"
import { limitar, LIMITES } from "@/lib/auth/rate-limit"
import { destinoSeguro } from "@/lib/auth/destino"
import { renovarSessao } from "@/lib/auth/sessao"
import { env } from "@/lib/config/env"
import { ipDaRequisicao } from "@/lib/http/rota"

/**
 * Renovação silenciosa em navegação: o `proxy.ts` manda para cá quando o access token expirou.
 * Se o refresh ainda vale, rotaciona e volta ao destino; senão, vai ao login. GET sem corpo, e só
 * redireciona para caminho interno, então não há ação de risco para CSRF.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const destino = destinoSeguro(url.searchParams.get("destino"))
  const base = env().APP_URL

  const limite = limitar(`renovar:${ipDaRequisicao(request)}`, LIMITES.refresh)
  const atual = limite.ok ? await lerCookieRefresh() : undefined
  const tokens = atual ? await renovarSessao(atual) : null

  if (!tokens) {
    await limparCookiesDeSessao()
    return NextResponse.redirect(new URL(`/login?destino=${encodeURIComponent(destino)}`, base))
  }
  await gravarCookiesDeSessao(tokens.acesso, tokens.refresh)
  return NextResponse.redirect(new URL(destino, base))
}
