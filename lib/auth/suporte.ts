import { randomBytes } from "node:crypto"

import { hashToken } from "@/lib/auth/tokens"
import type { Prisma } from "@/lib/generated/prisma/client"
import { naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"

export const DURACAO_SUPORTE_SEGUNDOS = 30 * 60

export async function iniciarSuporte(operadorId: string, sessaoId: string, tenantId: string, motivo: string) {
  const token = randomBytes(32).toString("base64url")
  const expiraEm = new Date(Date.now() + DURACAO_SUPORTE_SEGUNDOS * 1000).toISOString()
  await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.findFirst({ where: { id: tenantId, status: { not: "CANCELADO" }, assinatura: { status: "CORTESIA" } }, select: { id: true } })
    if (!tenant) throw naoEncontrado("Negócio do piloto")
    await tx.auditLog.create({ data: {
      tenantId, userId: operadorId, entidade: "SessaoDeSuporte", entidadeId: hashToken(token),
      acao: "INICIAR_SUPORTE", depois: { sessaoId, motivo, expiraEm },
    } })
  })
  return token
}

async function lerSuporte(db: Pick<Prisma.TransactionClient, "auditLog">, operadorId: string, sessaoId: string, tokenHash: string) {
  const registros = await db.auditLog.findMany({
    where: { userId: operadorId, entidade: "SessaoDeSuporte", entidadeId: tokenHash },
    select: { acao: true, depois: true, tenantId: true },
    take: 2,
  })
  if (registros.length !== 1 || registros[0]?.acao !== "INICIAR_SUPORTE") return null
  const inicio = registros[0]
  const dados = inicio.depois as { sessaoId?: string; expiraEm?: string } | null
  if (dados?.sessaoId !== sessaoId || !dados.expiraEm || dados.expiraEm <= new Date().toISOString()) return null
  return { tenantId: inicio.tenantId, expiraEm: dados.expiraEm }
}

export function obterSuporte(operadorId: string, sessaoId: string, token: string) {
  return lerSuporte(prisma, operadorId, sessaoId, hashToken(token))
}

export async function encerrarSuporte(operadorId: string, sessaoId: string, token: string) {
  const tokenHash = hashToken(token)
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`suporte:${tokenHash}`}))`
    const suporte = await lerSuporte(tx, operadorId, sessaoId, tokenHash)
    if (!suporte) return
    await tx.auditLog.create({ data: {
      tenantId: suporte.tenantId, userId: operadorId, entidade: "SessaoDeSuporte", entidadeId: tokenHash,
      acao: "ENCERRAR_SUPORTE",
    } })
  })
}
