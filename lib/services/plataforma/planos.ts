import type { z } from "zod"

import { naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import type { esquemaEdicaoDePlano } from "@/lib/schemas/plataforma-assinatura"

type Edicao = z.infer<typeof esquemaEdicaoDePlano>

const SELECAO = {
  id: true,
  codigo: true,
  nome: true,
  precoMensalCentavos: true,
  limitePedidosMes: true,
  limiteProdutos: true,
  limiteMembros: true,
  limiteCreditosAssistenteMes: true,
  modulosIncluidos: true,
  ativo: true,
  createdAt: true,
} as const

export async function listarPlanosPlataforma() {
  return prisma.planoSaas.findMany({
    orderBy: { precoMensalCentavos: "asc" },
    select: SELECAO,
  })
}

export async function obterPlanoPlataforma(id: string) {
  const plano = await prisma.planoSaas.findUnique({ where: { id }, select: SELECAO })
  if (!plano) throw naoEncontrado("Plano")
  return plano
}

export async function atualizarPlanoPlataforma(userId: string, id: string, edicao: Edicao) {
  const atual = await prisma.planoSaas.findUnique({ where: { id }, select: SELECAO })
  if (!atual) throw naoEncontrado("Plano")
  const atualizado = await prisma.planoSaas.update({
    where: { id },
    data: {
      ...(edicao.nome !== undefined ? { nome: edicao.nome } : {}),
      ...(edicao.precoMensalCentavos !== undefined ? { precoMensalCentavos: edicao.precoMensalCentavos } : {}),
      ...(edicao.limitePedidosMes !== undefined ? { limitePedidosMes: edicao.limitePedidosMes } : {}),
      ...(edicao.limiteProdutos !== undefined ? { limiteProdutos: edicao.limiteProdutos } : {}),
      ...(edicao.limiteMembros !== undefined ? { limiteMembros: edicao.limiteMembros } : {}),
      ...(edicao.limiteCreditosAssistenteMes !== undefined ? { limiteCreditosAssistenteMes: edicao.limiteCreditosAssistenteMes } : {}),
      ...(edicao.modulosIncluidos !== undefined ? { modulosIncluidos: edicao.modulosIncluidos } : {}),
      ...(edicao.ativo !== undefined ? { ativo: edicao.ativo } : {}),
    },
    select: SELECAO,
  })
  // AuditLog exige tenantId; registramos no tenant da plataforma do próprio admin via entidade PlanoSaas
  // usando um tenant sentinela não é possível — gravamos em EventoProduto? Não.
  // Preferência: audit só quando há tenant. Para catálogo global, usamos o primeiro membership do admin se houver.
  const membership = await prisma.membership.findFirst({
    where: { userId, ativo: true },
    select: { tenantId: true },
  })
  if (membership) {
    await prisma.auditLog.create({
      data: {
        tenantId: membership.tenantId,
        userId,
        entidade: "PlanoSaas",
        entidadeId: atualizado.id,
        acao: "ATUALIZAR_PLANO_PLATAFORMA",
        antes: atual,
        depois: atualizado,
      },
    })
  }
  return atualizado
}
