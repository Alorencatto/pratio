import { cookies } from "next/headers"

import { env } from "@/lib/config/env"

import { DURACAO_ACESSO_SEGUNDOS, DURACAO_REFRESH_SEGUNDOS } from "./tokens"

export const COOKIE_ACESSO = "pratio_acesso"
export const COOKIE_SUPORTE = "pratio_suporte"
export const COOKIE_REFRESH = "pratio_refresh"
/** O refresh só trafega nas rotas de autenticação. */
export const CAMINHO_REFRESH = "/api/auth"

function base() {
  return {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax" as const,
  }
}

export async function gravarCookiesDeSessao(acesso: string, refresh: string): Promise<void> {
  const jar = await cookies()
  jar.set(COOKIE_ACESSO, acesso, { ...base(), path: "/", maxAge: DURACAO_ACESSO_SEGUNDOS })
  jar.set(COOKIE_REFRESH, refresh, { ...base(), path: CAMINHO_REFRESH, maxAge: DURACAO_REFRESH_SEGUNDOS })
}

export async function gravarCookieDeAcesso(acesso: string): Promise<void> {
  const jar = await cookies()
  jar.set(COOKIE_ACESSO, acesso, { ...base(), path: "/", maxAge: DURACAO_ACESSO_SEGUNDOS })
}

export async function limparCookiesDeSessao(): Promise<void> {
  const jar = await cookies()
  jar.set(COOKIE_ACESSO, "", { ...base(), path: "/", maxAge: 0 })
  jar.set(COOKIE_SUPORTE, "", { ...base(), path: "/", maxAge: 0 })
  jar.set(COOKIE_REFRESH, "", { ...base(), path: CAMINHO_REFRESH, maxAge: 0 })
}

export async function lerCookieAcesso(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_ACESSO)?.value
}

export async function lerCookieRefresh(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_REFRESH)?.value
}

export async function lerCookieSuporte() {
  return (await cookies()).get(COOKIE_SUPORTE)?.value
}

export async function gravarCookieSuporte(token: string, maxAge: number) {
  (await cookies()).set(COOKIE_SUPORTE, token, { ...base(), path: "/", maxAge })
}
