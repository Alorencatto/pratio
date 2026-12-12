import type { Prisma } from "@/lib/generated/prisma/client"
import type { EventoIfood } from "@/lib/integrations/ifood/cliente-ifood"
import { prisma } from "@/lib/prisma"

const PROVEDOR = "ifood"

export type EventoIfoodNormalizado = {
  eventoId: string
  tipo: string
  orderId?: string
  merchantId?: string
  payload: Record<string, unknown>
}

export function normalizarEventoIfood(bruto: EventoIfood | Record<string, unknown>): EventoIfoodNormalizado | null {
  const id = typeof bruto.id === "string" ? bruto.id : ""
  if (!id) return null
  const tipo =
    (typeof bruto.fullCode === "string" && bruto.fullCode) ||
    (typeof bruto.code === "string" && bruto.code) ||
    "DESCONHECIDO"
  return {
    eventoId: id,
    tipo,
    orderId: typeof bruto.orderId === "string" ? bruto.orderId : undefined,
    merchantId: typeof bruto.merchantId === "string" ? bruto.merchantId : undefined,
    payload: bruto as Record<string, unknown>,
  }
}

/** Persiste o evento com dedupe. Retorna se precisa processar. */
export async function ingerirEventoIfood(bruto: EventoIfood | Record<string, unknown>) {
  const normalizado = normalizarEventoIfood(bruto)
  if (!normalizado) return { aceito: false as const, motivo: "SEM_ID" as const }

  const registro = await prisma.eventoWebhook.upsert({
    where: { provedor_eventoId: { provedor: PROVEDOR, eventoId: normalizado.eventoId } },
    create: {
      provedor: PROVEDOR,
      eventoId: normalizado.eventoId,
      tipo: normalizado.tipo,
      payload: normalizado.payload as Prisma.InputJsonValue,
    },
    update: {},
    select: { id: true, processadoEm: true, erro: true },
  })

  if (registro.processadoEm) {
    return { aceito: true as const, duplicado: true as const, eventoId: normalizado.eventoId, registroId: registro.id, normalizado }
  }
  return { aceito: true as const, duplicado: false as const, eventoId: normalizado.eventoId, registroId: registro.id, normalizado }
}

export async function marcarEventoProcessado(registroId: string, erro?: string) {
  await prisma.eventoWebhook.update({
    where: { id: registroId },
    data: erro
      ? { erro: erro.slice(0, 500), processadoEm: null }
      : { processadoEm: new Date(), erro: null },
  })
}
