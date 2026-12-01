import { createHash, randomBytes } from "node:crypto"

import { jwtVerify, SignJWT } from "jose"

import { env } from "@/lib/config/env"

const EMISSOR = "pratio"
export const DURACAO_ACESSO_SEGUNDOS = 15 * 60
export const DURACAO_REFRESH_SEGUNDOS = 30 * 24 * 60 * 60
export const DURACAO_TOKEN_EMAIL_SEGUNDOS = 24 * 60 * 60
export const DURACAO_TOKEN_RESET_SEGUNDOS = 60 * 60
export const DURACAO_IMPERSONACAO_SEGUNDOS = 30 * 60

const chave = (valor: string) => new TextEncoder().encode(valor)

export interface ClaimsAcesso {
  /** userId */
  sub: string
  /** id da Sessao */
  sid: string
  /** tenant ativo (null para equipe da plataforma sem tenant) */
  tid: string | null
  /** superAdmin da plataforma */
  sa: boolean
}

export async function assinarAcesso(claims: ClaimsAcesso): Promise<string> {
  return new SignJWT({ sid: claims.sid, tid: claims.tid, sa: claims.sa })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(EMISSOR)
    .setAudience("pratio:acesso")
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_ACESSO_SEGUNDOS}s`)
    .sign(chave(env().JWT_SECRET))
}

export async function verificarAcesso(token: string): Promise<ClaimsAcesso | null> {
  try {
    const { payload } = await jwtVerify(token, chave(env().JWT_SECRET), {
      issuer: EMISSOR,
      audience: "pratio:acesso",
      algorithms: ["HS256"],
    })
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null
    return {
      sub: payload.sub,
      sid: payload.sid,
      tid: typeof payload.tid === "string" ? payload.tid : null,
      sa: payload.sa === true,
    }
  } catch {
    return null
  }
}

export interface ClaimsRefresh {
  sub: string
  sid: string
}

export async function assinarRefresh(claims: ClaimsRefresh): Promise<string> {
  return new SignJWT({ sid: claims.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(EMISSOR)
    .setAudience("pratio:refresh")
    .setJti(randomBytes(16).toString("hex")) // torna cada refresh único (rotação)
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_REFRESH_SEGUNDOS}s`)
    .sign(chave(env().JWT_REFRESH_SECRET))
}

export async function verificarRefresh(token: string): Promise<ClaimsRefresh | null> {
  try {
    const { payload } = await jwtVerify(token, chave(env().JWT_REFRESH_SECRET), {
      issuer: EMISSOR,
      audience: "pratio:refresh",
      algorithms: ["HS256"],
    })
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null
    return { sub: payload.sub, sid: payload.sid }
  } catch {
    return null
  }
}

export type FinalidadeTokenEmail = "verificar-email" | "redefinir-senha"

/** Impressão curta de um valor que muda quando o dado muda (e-mail, hash de senha). */
export function impressao(valor: string): string {
  return hashToken(valor).slice(0, 16)
}

/**
 * Token assinado de uso único lógico, sem tabela no banco (ADR 0004):
 * - `verificar-email`: carrega a impressão do e-mail; vale 24 h; verificar duas vezes é inofensivo.
 * - `redefinir-senha`: carrega a impressão do hash de senha atual; trocar a senha o invalida; vale 1 h.
 */
export async function assinarTokenEmail(
  finalidade: FinalidadeTokenEmail,
  userId: string,
  fingerprint: string,
): Promise<string> {
  const duracao = finalidade === "verificar-email" ? DURACAO_TOKEN_EMAIL_SEGUNDOS : DURACAO_TOKEN_RESET_SEGUNDOS
  return new SignJWT({ fp: fingerprint })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(EMISSOR)
    .setAudience(`pratio:${finalidade}`)
    .setIssuedAt()
    .setExpirationTime(`${duracao}s`)
    .sign(chave(env().JWT_SECRET))
}

export async function verificarTokenEmail(
  finalidade: FinalidadeTokenEmail,
  token: string,
): Promise<{ userId: string; fingerprint: string } | null> {
  try {
    const { payload } = await jwtVerify(token, chave(env().JWT_SECRET), {
      issuer: EMISSOR,
      audience: `pratio:${finalidade}`,
      algorithms: ["HS256"],
    })
    if (typeof payload.sub !== "string" || typeof payload.fp !== "string") return null
    return { userId: payload.sub, fingerprint: payload.fp }
  } catch {
    return null
  }
}

/** SHA-256 em hex: é o que guardamos de refresh tokens e convites (nunca o token). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export interface ClaimsImpersonacao {
  /** userId do superAdmin (ator original) */
  sub: string
  /** id da sessão do superAdmin */
  sid: string
  /** tenantId alvo da impersonação */
  tid: string
  /** nome do tenant alvo para exibição no banner */
  nomeTenant: string
  /** motivo obrigatório informado pelo suporte */
  motivo: string
  /** expiração em ISO UTC */
  expiraEm: string
}

export async function assinarImpersonacao(
  claims: Omit<ClaimsImpersonacao, "expiraEm">,
): Promise<{ token: string; expiraEm: string }> {
  const expiraEm = new Date(Date.now() + DURACAO_IMPERSONACAO_SEGUNDOS * 1000).toISOString()
  const token = await new SignJWT({
    sid: claims.sid,
    tid: claims.tid,
    nomeTenant: claims.nomeTenant,
    motivo: claims.motivo,
    expiraEm,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(EMISSOR)
    .setAudience("pratio:impersonacao")
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_IMPERSONACAO_SEGUNDOS}s`)
    .sign(chave(env().JWT_SECRET))
  return { token, expiraEm }
}

export async function verificarImpersonacao(token: string): Promise<ClaimsImpersonacao | null> {
  try {
    const { payload } = await jwtVerify(token, chave(env().JWT_SECRET), {
      issuer: EMISSOR,
      audience: "pratio:impersonacao",
      algorithms: ["HS256"],
    })
    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.tid !== "string" ||
      typeof payload.nomeTenant !== "string" ||
      typeof payload.motivo !== "string" ||
      typeof payload.expiraEm !== "string"
    ) {
      return null
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      tid: payload.tid,
      nomeTenant: payload.nomeTenant,
      motivo: payload.motivo,
      expiraEm: payload.expiraEm,
    }
  } catch {
    return null
  }
}
