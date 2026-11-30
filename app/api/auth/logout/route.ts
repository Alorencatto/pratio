import { NextResponse } from "next/server"

import { obterContexto } from "@/lib/auth/contexto"
import { lerCookieRefresh, limparCookiesDeSessao } from "@/lib/auth/cookies"
import { encerrarSessao, encerrarSessaoPeloRefresh } from "@/lib/auth/sessao"
import { rota } from "@/lib/http/rota"

export const POST = rota(async () => {
  const contexto = await obterContexto()
  if (contexto) await encerrarSessao(contexto.sessaoId)
  else await encerrarSessaoPeloRefresh(await lerCookieRefresh())
  await limparCookiesDeSessao()
  return NextResponse.json({ ok: true })
})
