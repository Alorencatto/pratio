import type { z } from "zod"

import { conflito, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import type { esquemaOperacaoDeAssinatura } from "@/lib/schemas/plataforma-assinatura"

type Operacao = z.infer<typeof esquemaOperacaoDeAssinatura>

export async function operarAssinaturaNaPlataforma(userId: string, tenantId: string, operacao: Operacao) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plataforma-assinatura:${tenantId}`}))`
    const assinatura = await tx.assinaturaSaas.findUnique({ where: { tenantId }, select: { id: true, status: true, planoId: true, plano: { select: { codigo: true } } } })
    if (!assinatura) throw naoEncontrado("Assinatura")
    if (operacao.acao === "pagamento") {
      await tx.assinaturaSaas.update({ where: { tenantId }, data: { status: "ATIVA", inadimplenteDesdeEm: null, suspenderEm: null } })
      await tx.tenant.updateMany({ where: { id: tenantId, status: "SUSPENSO" }, data: { status: "ATIVO" } })
      await tx.auditLog.create({ data: { tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id, acao: "REGISTRAR_PAGAMENTO_PLATAFORMA", depois: { valorCentavos: operacao.valorCentavos, data: operacao.data, referencia: operacao.referencia } } })
      return { ok: true }
    }
    const dados = operacao.acao === "plano"
      ? { plano: await tx.planoSaas.findUnique({ where: { codigo: operacao.codigo }, select: { id: true } }) }
      : null
    if (operacao.acao === "plano" && !dados?.plano) throw conflito("PLANO_NAO_ENCONTRADO", "Plano não encontrado.")
    const antes = { status: assinatura.status, plano: assinatura.plano.codigo }
    const gratis = operacao.acao === "status" && operacao.status === "CANCELADA"
      ? await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
      : null
    const atualizado = await tx.assinaturaSaas.update({ where: { tenantId }, data: { ...(dados?.plano ? { planoId: dados.plano.id } : {}), ...(gratis ? { planoId: gratis.id, canceladaEm: new Date(), proximaCobrancaEm: null } : {}), ...(operacao.acao === "status" ? { status: operacao.status, ...(operacao.status === "INADIMPLENTE" ? { inadimplenteDesdeEm: new Date(), suspenderEm: new Date(Date.now() + 3 * 86_400_000) } : { inadimplenteDesdeEm: null, suspenderEm: null }) } : {}) }, select: { id: true, status: true, plano: { select: { codigo: true } } } })
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "AssinaturaSaas", entidadeId: atualizado.id, acao: "ALTERAR_ASSINATURA_PLATAFORMA", antes, depois: { status: atualizado.status, plano: atualizado.plano.codigo } } })
    return atualizado
  })
}

export async function listarEventosWebhook(limite = 50) {
  return prisma.eventoWebhook.findMany({ orderBy: { createdAt: "desc" }, take: Math.min(Math.max(limite, 1), 100), select: { id: true, provedor: true, eventoId: true, tipo: true, processadoEm: true, erro: true, createdAt: true } })
}
