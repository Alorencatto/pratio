import { randomInt } from "node:crypto"

import { hashToken } from "@/lib/auth/tokens"
import type { CanalAssistente } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const MINUTOS_VALIDADE_CODIGO = 10

function gerarCodigoDeSeisDigitos(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0")
}

/** Gera um código de vínculo de uso único para o usuário logado. */
export async function gerarCodigoDeVinculo(tenantId: string, userId: string) {
  const codigo = gerarCodigoDeSeisDigitos()
  const expiraEm = new Date(Date.now() + MINUTOS_VALIDADE_CODIGO * 60_000)
  const registro = await prismaDoTenant(tenantId).codigoVinculo.create({
    data: {
      tenantId,
      userId,
      codigoHash: hashToken(codigo),
      expiraEm,
    },
    select: { id: true, expiraEm: true },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "CodigoVinculo",
    entidadeId: registro.id,
    acao: "CRIAR",
    depois: { expiraEm: expiraEm.toISOString() },
  })
  return { codigo, expiraEm: registro.expiraEm.toISOString(), minutosValidade: MINUTOS_VALIDADE_CODIGO }
}

/**
 * Consome o código de vínculo (uso único) e cria/reativa o VinculoCanal.
 * Lookup do código e do vínculo usa o client bruto: a identidade ainda não tem tenant.
 */
export async function consumirCodigoDeVinculo(entrada: {
  codigo: string
  canal: CanalAssistente
  usuarioCanal: string
  chatId: string
}) {
  const codigoHash = hashToken(entrada.codigo)
  const agora = new Date()

  const resultado = await prisma.$transaction(async (tx) => {
    const codigo = await tx.codigoVinculo.findUnique({
      where: { codigoHash },
      select: { id: true, tenantId: true, userId: true, expiraEm: true, usadoEm: true },
    })
    if (!codigo || codigo.usadoEm || codigo.expiraEm <= agora) {
      throw new ErroDeNegocio(401, "CODIGO_INVALIDO", "Código inválido, expirado ou já usado.")
    }

    const membership = await tx.membership.findFirst({
      where: { userId: codigo.userId, tenantId: codigo.tenantId, ativo: true, tenant: { status: { not: "CANCELADO" } } },
      select: { papel: true, user: { select: { nome: true, ativo: true } }, tenant: { select: { nome: true } } },
    })
    if (!membership || !membership.user.ativo) {
      throw new ErroDeNegocio(401, "CODIGO_INVALIDO", "Código inválido, expirado ou já usado.")
    }

    const existente = await tx.vinculoCanal.findUnique({
      where: { canal_usuarioCanal: { canal: entrada.canal, usuarioCanal: entrada.usuarioCanal } },
      select: { id: true, tenantId: true, userId: true, revogadoEm: true },
    })
    if (existente && !existente.revogadoEm && (existente.tenantId !== codigo.tenantId || existente.userId !== codigo.userId)) {
      throw new ErroDeNegocio(409, "CANAL_JA_VINCULADO", "Este canal já está vinculado a outra conta. Revogue o vínculo anterior no painel.")
    }

    await tx.codigoVinculo.update({ where: { id: codigo.id }, data: { usadoEm: agora } })

    const vinculo = existente
      ? await tx.vinculoCanal.update({
          where: { id: existente.id },
          data: {
            tenantId: codigo.tenantId,
            userId: codigo.userId,
            chatId: entrada.chatId,
            revogadoEm: null,
          },
          select: { id: true },
        })
      : await tx.vinculoCanal.create({
          data: {
            tenantId: codigo.tenantId,
            userId: codigo.userId,
            canal: entrada.canal,
            usuarioCanal: entrada.usuarioCanal,
            chatId: entrada.chatId,
          },
          select: { id: true },
        })

    return {
      vinculoId: vinculo.id,
      tenantId: codigo.tenantId,
      userId: codigo.userId,
      nomeUsuario: membership.user.nome,
      nomeNegocio: membership.tenant.nome,
      papel: membership.papel,
    }
  })

  await registrarAuditoria({
    tenantId: resultado.tenantId,
    userId: resultado.userId,
    entidade: "VinculoCanal",
    entidadeId: resultado.vinculoId,
    acao: "CRIAR",
    depois: { canal: entrada.canal, usuarioCanal: entrada.usuarioCanal, chatId: entrada.chatId },
  })

  return {
    ...resultado,
    texto: `Pronto, ${resultado.nomeUsuario}! Seu ${entrada.canal === "TELEGRAM" ? "Telegram" : "WhatsApp"} está vinculado ao negócio ${resultado.nomeNegocio}. Pode perguntar sobre o dia, pedidos, estoque e produção.`,
  }
}

export async function listarVinculosDoTenant(tenantId: string) {
  const itens = await prismaDoTenant(tenantId).vinculoCanal.findMany({
    where: { revogadoEm: null, canal: { in: ["TELEGRAM", "WHATSAPP"] } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      canal: true,
      usuarioCanal: true,
      chatId: true,
      resumoDiarioAtivo: true,
      createdAt: true,
      userId: true,
    },
  })
  const userIds = [...new Set(itens.map((i) => i.userId))]
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, nome: true, email: true },
  })
  const porId = new Map(users.map((u) => [u.id, u]))
  return {
    itens: itens.map((item) => ({
      ...item,
      canal: item.canal as "TELEGRAM" | "WHATSAPP",
      createdAt: item.createdAt.toISOString(),
      usuario: porId.get(item.userId) ?? { id: item.userId, nome: "Membro", email: "" },
    })),
  }
}

export async function alterarResumoDiario(tenantId: string, userId: string, vinculoId: string, resumoDiarioAtivo: boolean) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.vinculoCanal.findFirst({ where: { id: vinculoId, revogadoEm: null }, select: { id: true, resumoDiarioAtivo: true } })
  if (!atual) throw new ErroDeNegocio(404, "NAO_ENCONTRADO", "Vínculo não encontrado.")
  const atualizado = await db.vinculoCanal.update({
    where: { id: vinculoId },
    data: { resumoDiarioAtivo },
    select: { id: true, resumoDiarioAtivo: true },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "VinculoCanal",
    entidadeId: vinculoId,
    acao: "ATUALIZAR",
    antes: { resumoDiarioAtivo: atual.resumoDiarioAtivo },
    depois: { resumoDiarioAtivo: atualizado.resumoDiarioAtivo },
  })
  return atualizado
}

export async function revogarVinculo(tenantId: string, userId: string, vinculoId: string) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.vinculoCanal.findFirst({ where: { id: vinculoId, revogadoEm: null }, select: { id: true } })
  if (!atual) throw new ErroDeNegocio(404, "NAO_ENCONTRADO", "Vínculo não encontrado.")
  await db.vinculoCanal.update({ where: { id: vinculoId }, data: { revogadoEm: new Date(), resumoDiarioAtivo: false } })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "VinculoCanal",
    entidadeId: vinculoId,
    acao: "EXCLUIR",
  })
}

/** Lista vínculos com opt-in de resumo (cross-tenant; usado pelo n8n no agendamento). */
export async function listarVinculosComResumo(canal: CanalAssistente) {
  return prisma.vinculoCanal.findMany({
    where: { canal, resumoDiarioAtivo: true, revogadoEm: null, tenant: { status: { not: "CANCELADO" } } },
    select: {
      id: true,
      tenantId: true,
      userId: true,
      chatId: true,
      canal: true,
      tenant: { select: { timezone: true, nome: true } },
    },
  })
}

export async function revogarVinculoPeloCanal(identidade: { canal: CanalAssistente; usuarioCanal: string; chatId: string }) {
  await prisma.$transaction(async (tx) => {
    const vinculo = await tx.vinculoCanal.findUnique({
      where: { canal_usuarioCanal: { canal: identidade.canal, usuarioCanal: identidade.usuarioCanal } },
      select: { id: true, tenantId: true, userId: true, chatId: true, revogadoEm: true },
    })
    if (!vinculo || vinculo.revogadoEm || vinculo.chatId !== identidade.chatId) return

    const revogado = await tx.vinculoCanal.updateMany({
      where: { id: vinculo.id, tenantId: vinculo.tenantId, chatId: identidade.chatId, revogadoEm: null },
      data: { revogadoEm: new Date(), resumoDiarioAtivo: false },
    })
    if (revogado.count === 0) return

    await tx.auditLog.create({
      data: {
        tenantId: vinculo.tenantId,
        userId: vinculo.userId,
        entidade: "VinculoCanal",
        entidadeId: vinculo.id,
        acao: "REVOGAR_VINCULO",
        depois: { origem: "ASSISTENTE", canal: identidade.canal },
      },
    })
  })
}
