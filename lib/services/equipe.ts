import { randomBytes } from "node:crypto"

import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { hashToken } from "@/lib/auth/tokens"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import type { DadosCriarConvite, DadosAtualizarMembro } from "@/lib/schemas/equipe"

export const DURACAO_CONVITE_DIAS = 7

const rotulosDosPapeis: Record<PapelMembro, string> = {
  DONO: "Dono",
  GERENTE: "Gerente",
  COZINHA: "Cozinha",
  ATENDENTE: "Atendente",
  ENTREGADOR: "Entregador",
}

export function rotuloDoPapel(papel: PapelMembro): string {
  return rotulosDosPapeis[papel]
}

async function verificarLimiteDeMembros(tenantId: string): Promise<void> {
  const db = prismaDoTenant(tenantId)
  const assinatura = await db.assinaturaSaas.findUnique({ where: { tenantId }, select: { planoId: true } })
  const plano = assinatura ? await db.planoSaas.findUnique({ where: { id: assinatura.planoId }, select: { limiteMembros: true } }) : null
  const limite = plano?.limiteMembros
  if (limite === null || limite === undefined) return

  const [ativos, pendentes] = await Promise.all([
    db.membership.count({ where: { ativo: true } }),
    db.convite.count({ where: { aceitoEm: null, expiraEm: { gt: new Date() } } }),
  ])
  if (ativos + pendentes >= limite) throw conflito("LIMITE_DE_MEMBROS", "O limite de membros do seu plano foi atingido.")
}

function novoToken(): string {
  return randomBytes(32).toString("base64url")
}

export async function listarEquipe(tenantId: string) {
  const db = prismaDoTenant(tenantId)
  const [membros, convites] = await Promise.all([
    db.membership.findMany({
      where: { ativo: true },
      orderBy: [{ papel: "asc" }, { createdAt: "asc" }],
      select: { id: true, papel: true, createdAt: true, user: { select: { id: true, nome: true, email: true } } },
    }),
    db.convite.findMany({
      where: { aceitoEm: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, papel: true, expiraEm: true, createdAt: true },
    }),
  ])
  return {
    membros: membros.map((membro) => ({ id: membro.id, userId: membro.user.id, nome: membro.user.nome, email: membro.user.email, papel: membro.papel, criadoEm: membro.createdAt })),
    convites: convites.filter((convite) => convite.expiraEm > new Date()).map((convite) => ({ id: convite.id, email: convite.email, papel: convite.papel, expiraEm: convite.expiraEm, criadoEm: convite.createdAt })),
  }
}

export async function criarConvite(tenantId: string, userId: string, dados: DadosCriarConvite) {
  const db = prismaDoTenant(tenantId)
  const membro = await db.membership.findFirst({ where: { userId, ativo: true, papel: "DONO" }, select: { id: true } })
  if (!membro) throw semPermissao()

  const existente = await db.membership.findFirst({ where: { ativo: true, user: { email: dados.email } }, select: { id: true } })
  if (existente) throw conflito("MEMBRO_JA_EXISTE", "Este e-mail já faz parte da equipe.")
  const conviteExistente = await db.convite.findFirst({ where: { email: dados.email, aceitoEm: null, expiraEm: { gt: new Date() } }, select: { id: true } })
  if (conviteExistente) throw conflito("CONVITE_JA_EXISTE", "Já existe um convite pendente para este e-mail.")
  await verificarLimiteDeMembros(tenantId)

  const token = novoToken()
  const convite = await db.convite.create({
    data: { tenantId, email: dados.email, papel: dados.papel, tokenHash: hashToken(token), expiraEm: new Date(Date.now() + DURACAO_CONVITE_DIAS * 86_400_000) },
    select: { id: true, email: true, papel: true, expiraEm: true },
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Convite", entidadeId: convite.id, acao: "CONVIDAR", depois: { email: convite.email, papel: convite.papel, expiraEm: convite.expiraEm.toISOString() } })
  return { ...convite, token }
}

export async function atualizarMembro(tenantId: string, userId: string, membroId: string, dados: DadosAtualizarMembro) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.membership.findFirst({ where: { id: membroId, ativo: true }, select: { id: true, papel: true, ativo: true, userId: true, user: { select: { nome: true, email: true } } } })
  if (!atual) throw naoEncontrado("Membro")
  const novoPapel = dados.papel ?? atual.papel
  const novoAtivo = dados.ativo ?? true
  if ((atual.papel === "DONO" && (novoPapel !== "DONO" || !novoAtivo)) || (novoPapel === "DONO" && !novoAtivo)) {
    const donos = await db.membership.count({ where: { papel: "DONO", ativo: true } })
    if (donos <= 1) throw conflito("ULTIMO_DONO", "O negócio precisa ter pelo menos um Dono ativo.")
  }
  const atualizado = await db.membership.update({ where: { id: membroId }, data: { papel: novoPapel, ativo: novoAtivo } })
  await registrarAuditoria({ tenantId, userId, entidade: "Membership", entidadeId: membroId, acao: novoAtivo ? "ALTERAR_PAPEL" : "REMOVER_MEMBRO", antes: { papel: atual.papel, ativo: atual.ativo }, depois: { papel: atualizado.papel, ativo: atualizado.ativo } })
  return atualizado
}
