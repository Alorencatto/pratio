import { exigirCriacaoNoPlano, travarCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { randomBytes } from "node:crypto"

import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { hashToken } from "@/lib/auth/tokens"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import type { DadosCriarConvite, DadosAtualizarMembro, FiltrosDeEquipe } from "@/lib/schemas/equipe"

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

function novoToken(): string {
  return randomBytes(32).toString("base64url")
}

export async function listarEquipe(tenantId: string, filtros: FiltrosDeEquipe = { papel: "todos", limite: 50 }) {
  const db = prismaDoTenant(tenantId)
  const filtroMembro = {
    ativo: true,
    ...(filtros.papel !== "todos" ? { papel: filtros.papel } : {}),
    ...(filtros.busca ? { user: { OR: [{ nome: { contains: filtros.busca, mode: "insensitive" as const } }, { email: { contains: filtros.busca, mode: "insensitive" as const } }] } } : {}),
  }
  if (filtros.cursor && !await db.membership.findFirst({ where: { ...filtroMembro, id: filtros.cursor }, select: { id: true } })) throw naoEncontrado("Membro")
  const [membros, convites] = await Promise.all([
    db.membership.findMany({
      where: filtroMembro,
      orderBy: [{ papel: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      take: filtros.limite + 1,
      ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
      select: { id: true, papel: true, createdAt: true, user: { select: { id: true, nome: true, email: true } } },
    }),
    db.convite.findMany({
      where: { aceitoEm: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, papel: true, expiraEm: true, createdAt: true },
    }),
  ])
  const itensMembros = membros.slice(0, filtros.limite)
  return {
    membros: itensMembros.map((membro) => ({ id: membro.id, userId: membro.user.id, nome: membro.user.nome, email: membro.user.email, papel: membro.papel, criadoEm: membro.createdAt })),
    proximoCursorMembros: membros.length > filtros.limite ? itensMembros.at(-1)?.id ?? null : null,
    convites: convites.filter((convite) => convite.expiraEm > new Date()).map((convite) => ({ id: convite.id, email: convite.email, papel: convite.papel, expiraEm: convite.expiraEm, criadoEm: convite.createdAt })),
  }
}

export async function criarConvite(tenantId: string, userId: string, dados: DadosCriarConvite) {
  const db = prismaDoTenant(tenantId)
  const token = novoToken()
  const convite = await db.$transaction(async (tx) => {
    await travarCriacaoNoPlano(tx, tenantId)
    const membro = await tx.membership.findFirst({ where: { userId, ativo: true, papel: "DONO" }, select: { id: true } })
    if (!membro) throw semPermissao()
    const existente = await tx.membership.findFirst({ where: { ativo: true, user: { email: dados.email } }, select: { id: true } })
    if (existente) throw conflito("MEMBRO_JA_EXISTE", "Este e-mail já faz parte da equipe.")
    const pendente = await tx.convite.findFirst({ where: { email: dados.email, aceitoEm: null, expiraEm: { gt: new Date() } }, select: { id: true } })
    if (pendente) throw conflito("CONVITE_JA_EXISTE", "Já existe um convite pendente para este e-mail.")
    await exigirCriacaoNoPlano(tx, tenantId, "membros")
    return tx.convite.create({
      data: { tenantId, email: dados.email, papel: dados.papel, tokenHash: hashToken(token), expiraEm: new Date(Date.now() + DURACAO_CONVITE_DIAS * 86_400_000) },
      select: { id: true, email: true, papel: true, expiraEm: true },
    })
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
