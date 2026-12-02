import { cache } from "react"

import type { Modulo, PapelMembro } from "@/lib/generated/prisma/enums"
import { prisma } from "@/lib/prisma"

import { lerCookieAcesso, lerCookieSuporte } from "./cookies"
import { obterSuporte } from "./suporte"
import { verificarAcesso } from "./tokens"

export interface ContextoSessao {
  userId: string
  nome: string
  email: string
  emailVerificado: boolean
  sessaoId: string
  superAdmin: boolean
  tenantId: string | null
  papel: PapelMembro | null
  modulos: Modulo[]
  suporte?: { expiraEm: string }
}

/** Contexto de um tenant (seção 8.1): `tenantId` e papel sempre vindos da sessão, nunca do cliente. */
export type ContextoTenant = ContextoSessao & { tenantId: string; papel: PapelMembro }

export function temTenant(contexto: ContextoSessao): contexto is ContextoTenant {
  return contexto.tenantId !== null && contexto.papel !== null
}

/** Resolve o contexto a partir do access token do cookie e do estado atual no banco. */
export const obterContexto = cache(async (): Promise<ContextoSessao | null> => {
  const token = await lerCookieAcesso()
  if (!token) return null
  const claims = await verificarAcesso(token)
  if (!claims) return null

  const sessao = await prisma.sessao.findUnique({
    where: { id: claims.sid },
    include: { user: { select: { id: true, nome: true, email: true, ativo: true, superAdmin: true, emailVerifiedAt: true } } },
  })
  if (!sessao || sessao.userId !== claims.sub || sessao.revokedAt || sessao.expiresAt <= new Date()) return null
  if (!sessao.user.ativo) return null

  let papel: PapelMembro | null = null
  let modulos: Modulo[] = []
  if (claims.tid) {
    const membership = await prisma.membership.findFirst({
      where: { userId: claims.sub, tenantId: claims.tid, ativo: true, tenant: { status: { not: "CANCELADO" } } },
      select: { papel: true, tenant: { select: { modulos: { where: { ativo: true }, select: { modulo: true } } } } },
    })
    if (membership) {
      papel = membership.papel
      modulos = membership.tenant.modulos.map((m) => m.modulo)
    }
  }

  const tokenSuporte = sessao.user.superAdmin ? await lerCookieSuporte() : undefined
  const suporte = tokenSuporte ? await obterSuporte(sessao.userId, sessao.id, tokenSuporte) : null
  if (suporte) {
    const tenant = await prisma.tenant.findFirst({
      where: { id: suporte.tenantId, status: { not: "CANCELADO" }, assinatura: { status: "CORTESIA" } },
      select: { modulos: { where: { ativo: true }, select: { modulo: true } } },
    })
    if (tenant) return {
      userId: sessao.user.id, nome: sessao.user.nome, email: sessao.user.email,
      emailVerificado: sessao.user.emailVerifiedAt !== null, sessaoId: sessao.id, superAdmin: true,
      tenantId: suporte.tenantId, papel: "GERENTE", modulos: tenant.modulos.map(({ modulo }) => modulo),
      suporte: { expiraEm: suporte.expiraEm },
    }
  }

  return {
    userId: sessao.user.id,
    nome: sessao.user.nome,
    email: sessao.user.email,
    emailVerificado: sessao.user.emailVerifiedAt !== null,
    sessaoId: sessao.id,
    superAdmin: sessao.user.superAdmin,
    tenantId: papel ? claims.tid : null,
    papel,
    modulos,
  }
})
