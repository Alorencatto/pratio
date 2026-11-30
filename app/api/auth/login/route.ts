import { NextResponse } from "next/server"

import { gravarCookiesDeSessao } from "@/lib/auth/cookies"
import { limitar, LIMITES } from "@/lib/auth/rate-limit"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaLogin } from "@/lib/schemas/auth"
import { entrar } from "@/lib/services/plataforma/autenticacao"

/** RF-002: login. Limite por IP+e-mail (tentativas de senha) e por IP (varredura de e-mails). */
export const POST = rota(async ({ corpo, request, ip }) => {
  const { email, senha } = esquemaLogin.parse(corpo)
  for (const [chave, regra] of [
    [`login:${ip}:${email}`, LIMITES.login],
    [`login-ip:${ip}`, LIMITES.loginPorIp],
  ] as const) {
    const resultado = limitar(chave, regra)
    if (!resultado.ok) {
      throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
        headers: { "Retry-After": String(resultado.retryAfterSegundos) },
      })
    }
  }
  const tokens = await entrar(email, senha, { userAgent: request.headers.get("user-agent"), ip })
  await gravarCookiesDeSessao(tokens.acesso, tokens.refresh)
  return NextResponse.json({ ok: true, destino: "/hoje" })
})
