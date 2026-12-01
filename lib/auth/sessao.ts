import { randomUUID } from "node:crypto"

import { prisma } from "@/lib/prisma"

import {
  assinarAcesso,
  assinarRefresh,
  DURACAO_REFRESH_SEGUNDOS,
  hashToken,
  verificarRefresh,
} from "./tokens"

export interface TokensDeSessao {
  acesso: string
  refresh: string
  sessaoId: string
}

interface OrigemDaSessao {
  userAgent?: string | null
  ip?: string | null
}

/** Tenant ativo do usuário: a primeira `Membership` ativa (no MVP, o Dono do próprio negócio). */
async function tenantAtivoDoUsuario(userId: string): Promise<string | null> {
  const membership = await prisma.membership.findFirst({
    where: { userId, ativo: true, tenant: { status: { not: "CANCELADO" } } },
    orderBy: { createdAt: "asc" },
    select: { tenantId: true },
  })
  return membership?.tenantId ?? null
}

/** Cria a sessão persistida (refresh guardado só como hash) e devolve os tokens. */
export async function criarSessao(
  user: { id: string; superAdmin: boolean },
  origem: OrigemDaSessao = {},
): Promise<TokensDeSessao> {
  const sessaoId = randomUUID()
  const tenantId = await tenantAtivoDoUsuario(user.id)
  const refresh = await assinarRefresh({ sub: user.id, sid: sessaoId })
  await prisma.sessao.create({
    data: {
      id: sessaoId,
      userId: user.id,
      tenantId,
      refreshTokenHash: hashToken(refresh),
      userAgent: origem.userAgent?.slice(0, 300) ?? null,
      ip: origem.ip?.slice(0, 64) ?? null,
      expiresAt: new Date(Date.now() + DURACAO_REFRESH_SEGUNDOS * 1000),
    },
  })
  await prisma.user.update({ where: { id: user.id }, data: { ultimoLoginEm: new Date() } })
  const acesso = await assinarAcesso({ sub: user.id, sid: sessaoId, tid: tenantId, sa: user.superAdmin })
  return { acesso, refresh, sessaoId }
}

/**
 * Troca o refresh por um novo par (rotação). Reutilizar um refresh já trocado indica roubo: a sessão
 * inteira é revogada.
 */
export async function renovarSessao(refreshRecebido: string): Promise<TokensDeSessao | null> {
  const claims = await verificarRefresh(refreshRecebido)
  if (!claims) return null

  const sessao = await prisma.sessao.findUnique({
    where: { id: claims.sid },
    include: { user: { select: { id: true, ativo: true, superAdmin: true } } },
  })
  if (!sessao || sessao.userId !== claims.sub) return null
  if (sessao.revokedAt || sessao.expiresAt <= new Date() || !sessao.user.ativo) return null

  if (sessao.refreshTokenHash !== hashToken(refreshRecebido)) {
    await prisma.sessao.update({ where: { id: sessao.id }, data: { revokedAt: new Date() } })
    return null
  }

  const atual = sessao.tenantId ? await prisma.membership.findFirst({
    where: { userId: sessao.userId, tenantId: sessao.tenantId, ativo: true, tenant: { status: { not: "CANCELADO" } } },
    select: { tenantId: true },
  }) : null
  const tenantId = atual?.tenantId ?? await tenantAtivoDoUsuario(sessao.userId)
  const refresh = await assinarRefresh({ sub: sessao.userId, sid: sessao.id })
  await prisma.sessao.update({
    where: { id: sessao.id },
    data: { refreshTokenHash: hashToken(refresh), lastUsedAt: new Date(), tenantId },
  })
  const acesso = await assinarAcesso({
    sub: sessao.userId,
    sid: sessao.id,
    tid: tenantId,
    sa: sessao.user.superAdmin,
  })
  return { acesso, refresh, sessaoId: sessao.id }
}

export async function encerrarSessao(sessaoId: string): Promise<void> {
  await prisma.sessao.updateMany({ where: { id: sessaoId, revokedAt: null }, data: { revokedAt: new Date() } })
}

/** Encerra a sessão a partir do refresh (logout sem access token válido). */
export async function encerrarSessaoPeloRefresh(refresh: string | undefined): Promise<void> {
  if (!refresh) return
  const claims = await verificarRefresh(refresh)
  if (claims) await encerrarSessao(claims.sid)
}

/** Revoga todas as sessões de um usuário (após troca/redefinição de senha). */
export async function revogarSessoesDoUsuario(userId: string): Promise<void> {
  await prisma.sessao.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } })
}

/** Troca o tenant ativo depois que uma pessoa aceita um convite. */
export async function selecionarTenantNaSessao(sessaoId: string, userId: string, tenantId: string): Promise<string | null> {
  const sessao = await prisma.sessao.findUnique({ where: { id: sessaoId }, include: { user: { select: { id: true, superAdmin: true } } } })
  if (!sessao || sessao.userId !== userId || sessao.revokedAt) return null
  await prisma.sessao.update({ where: { id: sessaoId }, data: { tenantId } })
  return assinarAcesso({ sub: userId, sid: sessaoId, tid: tenantId, sa: sessao.user.superAdmin })
}
