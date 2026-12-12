import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { ORDEM_DO_STATUS } from "@/lib/domain/status-pedido"

/** Códigos/nomes de evento do iFood → status Pratio. */
export const STATUS_POR_EVENTO_IFOOD: Record<string, StatusPedido | null> = {
  PLACED: "PENDENTE",
  PLC: "PENDENTE",
  CONFIRMED: "CONFIRMADO",
  CFM: "CONFIRMADO",
  PREPARATION_STARTED: "EM_PRODUCAO",
  PRS: "EM_PRODUCAO",
  READY_TO_PICKUP: "PRONTO",
  RTP: "PRONTO",
  DISPATCHED: "SAIU_PARA_ENTREGA",
  DSP: "SAIU_PARA_ENTREGA",
  CONCLUDED: "ENTREGUE",
  CON: "ENTREGUE",
  CANCELLED: "CANCELADO",
  CAN: "CANCELADO",
  CANCELLATION_REQUEST_FAILED: null,
  CARF: null,
}

export function statusDoEventoIfood(codigoOuNome: string): StatusPedido | null | undefined {
  return STATUS_POR_EVENTO_IFOOD[codigoOuNome]
}

/** Evento do iFood nunca regride o status, exceto CANCELLED. */
export function deveAplicarStatusIfood(atual: StatusPedido, novo: StatusPedido): boolean {
  if (novo === "CANCELADO") return atual !== "CANCELADO"
  if (atual === "CANCELADO") return false
  const iAtual = ORDEM_DO_STATUS.indexOf(atual)
  const iNovo = ORDEM_DO_STATUS.indexOf(novo)
  if (iAtual < 0 || iNovo < 0) return false
  return iNovo >= iAtual
}

/** Status que, em pedidos iFood (Fase 1), só mudam por evento do canal. */
export const STATUS_SO_POR_EVENTO_IFOOD: ReadonlySet<StatusPedido> = new Set([
  "CONFIRMADO",
  "CANCELADO",
  "ENTREGUE",
])

export const PRAZO_CONFIRMACAO_IFOOD_MS = 8 * 60 * 1000

export function segundosRestantesParaConfirmarIfood(criadoEm: Date, agora = new Date()): number {
  const restante = PRAZO_CONFIRMACAO_IFOOD_MS - (agora.getTime() - criadoEm.getTime())
  return Math.max(0, Math.ceil(restante / 1000))
}
