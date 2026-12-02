import { NextResponse } from "next/server"

import { obterContexto } from "@/lib/auth/contexto"
import { selecionarTenantNaSessao } from "@/lib/auth/sessao"
import { gravarCookieDeAcesso } from "@/lib/auth/cookies"
import { aceitarConvite, obterConvitePublico } from "@/lib/auth/convites"
import { naoAutenticado, conflito } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { LIMITES } from "@/lib/auth/rate-limit"

type Params = { token: string }

export const GET = rota<Params>(async ({ params }) => {
  const convite = await obterConvitePublico(params.token)
  if (!convite) throw conflito("CONVITE_INVALIDO", "Este convite é inválido, expirou ou já foi usado.")
  return NextResponse.json({ nomeNegocio: convite.nomeNegocio, papel: convite.papel, expiraEm: convite.expiraEm })
}, { limite: { nome: "convite", regra: LIMITES.convite } })

export const POST = rota<Params>(async ({ params }) => {
  const contexto = await obterContexto()
  if (!contexto) throw naoAutenticado()
  const resultado = await aceitarConvite(contexto.userId, params.token)
  const acesso = await selecionarTenantNaSessao(contexto.sessaoId, contexto.userId, resultado.tenantId)
  if (!acesso) throw naoAutenticado()
  // O refresh existente permanece válido; só o access token precisa refletir o tenant aceito.
  await gravarCookieDeAcesso(acesso)
  return NextResponse.json({ ok: true, destino: "/hoje" })
}, { limite: { nome: "convite-aceite", regra: LIMITES.convite } })
