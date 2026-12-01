import { cache } from "react"

import type { Modulo, PapelMembro } from "@/lib/generated/prisma/enums"
import { prisma } from "@/lib/prisma"

import { lerCookieAcesso, lerCookieImpersonacao } from "./cookies"
import { verificarAcesso, verificarImpersonacao } from "./tokens"

export interface ContextoImpersonacao {
  atorOriginalId: string
  atorOriginalNome: string
  tenantId: string
  tenantNome: string
  motivo: string
  expiraEm: string
}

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
  impersonacao: ContextoImpersonacao | null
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

  // Impersonação auditada (RF-010 / #27): exclusiva de superAdmin, vinculada à sessão atual e com expiração curta.
  if (sessao.user.superAdmin) {
    const tokenImp = await lerCookieImpersonacao()
    if (tokenImp) {
      const imp = await verificarImpersonacao(tokenImp)
      if (imp && imp.sub === sessao.user.id && imp.sid === sessao.id) {
        const tenantAlvo = await prisma.tenant.findFirst({
          where: { id: imp.tid, status: { not: "CANCELADO" } },
          select: {
            id: true,
            nome: true,
            modulos: { where: { ativo: true }, select: { modulo: true } },
          },
        })
        if (tenantAlvo) {
          return {
            userId: sessao.user.id,
            nome: sessao.user.nome,
            email: sessao.user.email,
            emailVerificado: sessao.user.emailVerifiedAt !== null,
            sessaoId: sessao.id,
            superAdmin: true,
            tenantId: tenantAlvo.id,
            papel: "DONO",
            modulos: tenantAlvo.modulos.map((m) => m.modulo),
            impersonacao: {
              atorOriginalId: sessao.user.id,
              atorOriginalNome: sessao.user.nome,
              tenantId: tenantAlvo.id,
              tenantNome: tenantAlvo.nome,
              motivo: imp.motivo,
              expiraEm: imp.expiraEm,
            },
          }
        }
      }
    }
  }

  let papel: PapelMembro | null = null
  let modulos: Modulo[] = []
  if (claims.tid) {
    const membership = await prisma.membership.findFirst({
      where: { userId: claims.sub, tenantId: claims.tid, ativo: true },
      select: { papel: true, tenant: { select: { modulos: { where: { ativo: true }, select: { modulo: true } } } } },
    })
    if (membership) {
      papel = membership.papel
      modulos = membership.tenant.modulos.map((m) => m.modulo)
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
    impersonacao: null,
  }
})
