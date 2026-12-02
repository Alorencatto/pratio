import { timingSafeEqual } from "node:crypto"

import { z } from "zod"

import { env } from "@/lib/config/env"
import type { Prisma } from "@/lib/generated/prisma/client"
import { DIAS_DE_CARENCIA } from "@/lib/services/assinatura-saas"
import { prisma } from "@/lib/prisma"

const eventoSchema = z.object({
  id: z.string().min(1),
  event: z.string().min(1),
  payment: z.object({ subscription: z.string().optional(), status: z.string().optional(), dueDate: z.string().optional() }).passthrough().optional(),
  subscription: z.object({ id: z.string().optional(), status: z.string().optional(), nextDueDate: z.string().optional() }).passthrough().optional(),
}).passthrough()

function tokenValido(recebido: string | null, esperado: string | undefined): boolean {
  if (!recebido || !esperado) return false
  const a = Buffer.from(recebido)
  const b = Buffer.from(esperado)
  return a.length === b.length && timingSafeEqual(a, b)
}

function dataAsaas(valor: string | undefined): Date | null {
  return valor && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T12:00:00.000Z`) : null
}

/** RF-006: recebe notificações Asaas, persiste primeiro e aplica transições de forma idempotente. */
export async function receberWebhookAsaas(payload: unknown, token: string | null) {
  const configuracao = env()
  if (!tokenValido(token, configuracao.ASAAS_WEBHOOK_TOKEN || undefined)) {
    return { aceito: false as const, status: 401 as const }
  }
  const evento = eventoSchema.parse(payload)
  const registro = await prisma.eventoWebhook.upsert({
    where: { provedor_eventoId: { provedor: "asaas", eventoId: evento.id } },
    create: { provedor: "asaas", eventoId: evento.id, tipo: evento.event, payload: payload as Prisma.InputJsonValue },
    update: {},
    select: { id: true, processadoEm: true },
  })
  if (registro.processadoEm) return { aceito: true as const, duplicado: true as const }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`webhook-asaas:${evento.id}`}))`
    const atual = await tx.eventoWebhook.findUnique({ where: { id: registro.id }, select: { processadoEm: true } })
    if (atual?.processadoEm) return { aceito: true as const, duplicado: true as const }

    const assinaturaGatewayId = evento.payment?.subscription ?? evento.subscription?.id
    const assinatura = assinaturaGatewayId ? await tx.assinaturaSaas.findFirst({ where: { gateway: "asaas", gatewayAssinaturaId: assinaturaGatewayId }, select: { id: true, tenantId: true, planoId: true, status: true } }) : null
    if (assinatura) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`assinatura-saas:${assinatura.tenantId}`}))`
      const agora = new Date()
      const vencimento = dataAsaas(evento.subscription?.nextDueDate ?? evento.payment?.dueDate)
      const recebido = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED", "PAYMENT_RECEIVED_IN_CASH"].includes(evento.event)
      const vencido = ["PAYMENT_OVERDUE", "PAYMENT_DUNNING_RECEIVED"].includes(evento.event)
      const cancelado = ["SUBSCRIPTION_DELETED", "SUBSCRIPTION_INACTIVATED", "PAYMENT_DELETED"].includes(evento.event)
      if (recebido) {
        await tx.assinaturaSaas.update({ where: { id: assinatura.id }, data: { status: "ATIVA", inadimplenteDesdeEm: null, suspenderEm: null, ...(vencimento ? { proximaCobrancaEm: vencimento } : {}) } })
        await tx.tenant.update({ where: { id: assinatura.tenantId }, data: { status: "ATIVO" } })
      } else if (vencido) {
        await tx.assinaturaSaas.update({ where: { id: assinatura.id }, data: { status: "INADIMPLENTE", inadimplenteDesdeEm: agora, suspenderEm: new Date(agora.getTime() + DIAS_DE_CARENCIA * 86_400_000), ...(vencimento ? { proximaCobrancaEm: vencimento } : {}) } })
      } else if (cancelado) {
        const gratis = await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
        await tx.assinaturaSaas.update({ where: { id: assinatura.id }, data: { status: "CANCELADA", ...(gratis ? { planoId: gratis.id } : {}), canceladaEm: agora, proximaCobrancaEm: null, inadimplenteDesdeEm: null, suspenderEm: null } })
      } else if (vencimento && evento.event === "SUBSCRIPTION_UPDATED") {
        await tx.assinaturaSaas.update({ where: { id: assinatura.id }, data: { proximaCobrancaEm: vencimento } })
      }
      await tx.auditLog.create({ data: { tenantId: assinatura.tenantId, entidade: "AssinaturaSaas", entidadeId: assinatura.id, acao: `WEBHOOK_${evento.event}`, depois: { provedor: "asaas", eventoId: evento.id, statusPagamento: evento.payment?.status } } })
    }

    await tx.eventoWebhook.update({ where: { id: registro.id }, data: { processadoEm: new Date(), erro: null } })
    return { aceito: true as const, duplicado: false as const, conhecido: Boolean(assinatura) }
  }).catch(async (erro) => {
    // O payload original permanece intacto; só o erro operacional fica disponível para diagnóstico/retry.
    try { await prisma.eventoWebhook.updateMany({ where: { provedor: "asaas", eventoId: evento.id, processadoEm: null }, data: { erro: erro instanceof Error ? erro.message.slice(0, 500) : "erro desconhecido" } }) } catch { /* o retry do gateway é a fonte de recuperação */ }
    throw erro
  })
}

export async function reprocessarWebhookAsaas(eventoId: string) {
  const evento = await prisma.eventoWebhook.findUnique({ where: { id: eventoId, provedor: "asaas" }, select: { payload: true } })
  if (!evento) return null
  await prisma.eventoWebhook.update({ where: { id: eventoId }, data: { processadoEm: null, erro: null } })
  return receberWebhookAsaas(evento.payload, env().ASAAS_WEBHOOK_TOKEN || null)
}
