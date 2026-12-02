import { NextResponse } from "next/server"

import { obterContexto } from "@/lib/auth/contexto"
import { lerCookieRefresh, lerCookieSuporte, limparCookiesDeSessao } from "@/lib/auth/cookies"
import { encerrarSessao, encerrarSessaoPeloRefresh } from "@/lib/auth/sessao"
import { encerrarSuporte } from "@/lib/auth/suporte"
import { rota } from "@/lib/http/rota"

export const POST = rota(async () => {
  const contexto = await obterContexto()
  if (contexto) {
    const suporte = contexto.superAdmin ? await lerCookieSuporte() : undefined
    if (suporte) await encerrarSuporte(contexto.userId, contexto.sessaoId, suporte)
    await encerrarSessao(contexto.sessaoId)
  } else await encerrarSessaoPeloRefresh(await lerCookieRefresh())
  await limparCookiesDeSessao()
  return NextResponse.json({ ok: true })
})
