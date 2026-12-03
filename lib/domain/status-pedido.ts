import type { PapelMembro, StatusPedido, TipoEntrega, EventoNotificacao } from "@/lib/generated/prisma/enums"

/** Fluxo operacional do pedido (sem CANCELADO, que continua terminal). */
export const ORDEM_DO_STATUS: readonly StatusPedido[] = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
]

/** Status em que o pedido já consumiu estoque de produto pronto (RF-805). */
export const STATUS_COM_ESTOQUE_BAIXADO: ReadonlySet<StatusPedido> = new Set([
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
])

const indice = (status: StatusPedido) => ORDEM_DO_STATUS.indexOf(status)

/**
 * Transições livres entre status do fluxo (ADR 0042).
 * `CANCELADO` continua terminal; o cancelamento com motivo segue em `/cancelar`.
 * Tipo de entrega e papel deixam de restringir a mudança (a API de status já autentica o membro).
 */
export function podeTransicionar(
  de: StatusPedido,
  para: StatusPedido,
  _tipoEntrega: TipoEntrega,
  _papel: PapelMembro,
): { ok: true } | { ok: false; code: string; motivo: string } {
  if (de === para) {
    return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "O pedido já está neste status." }
  }
  if (de === "CANCELADO") {
    return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "Pedido cancelado não pode mudar de status." }
  }
  if (para === "CANCELADO") {
    if (!podeCancelar(de)) {
      return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "Este pedido não pode mais ser cancelado." }
    }
    return { ok: true }
  }
  if (!ORDEM_DO_STATUS.includes(para)) {
    return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "Status de destino desconhecido." }
  }
  return { ok: true }
}

/** Próximo passo sugerido na barra de ações (um avanço natural; cancelar por último). */
export function proximosStatus(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] {
  if (status === "CANCELADO" || status === "ENTREGUE") {
    return []
  }
  let seguinte: StatusPedido | null = null
  if (status === "PRONTO") {
    seguinte = tipo === "ENTREGA" ? "SAIU_PARA_ENTREGA" : "ENTREGUE"
  } else {
    const i = indice(status)
    seguinte = i >= 0 && i < ORDEM_DO_STATUS.length - 1 ? ORDEM_DO_STATUS[i + 1]! : null
  }
  const destinos: StatusPedido[] = []
  if (seguinte && podeTransicionar(status, seguinte, tipo, papel).ok) destinos.push(seguinte)
  if (podeCancelar(status) && podeTransicionar(status, "CANCELADO", tipo, papel).ok) destinos.push("CANCELADO")
  return destinos
}

/** Passo imediatamente anterior no fluxo (atalho “voltar”). */
export function statusAnteriores(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] {
  if (status === "CANCELADO" || status === "PENDENTE") return []
  let anterior: StatusPedido | null = null
  if (status === "ENTREGUE") {
    anterior = tipo === "ENTREGA" ? "SAIU_PARA_ENTREGA" : "PRONTO"
  } else {
    const i = indice(status)
    anterior = i > 0 ? ORDEM_DO_STATUS[i - 1]! : null
  }
  return anterior && podeTransicionar(status, anterior, tipo, papel).ok ? [anterior] : []
}

/** Todos os destinos do kanban/menu: avanços, voltas e cancelar por último. */
export function destinosPossiveis(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] {
  if (status === "CANCELADO") return []
  const i = indice(status)
  const avancos = ORDEM_DO_STATUS.filter((s, idx) => idx > i && podeTransicionar(status, s, tipo, papel).ok)
  const voltas = ORDEM_DO_STATUS.filter((s, idx) => idx < i && podeTransicionar(status, s, tipo, papel).ok).reverse()
  const cancelar =
    podeCancelar(status) && podeTransicionar(status, "CANCELADO", tipo, papel).ok ? (["CANCELADO"] as StatusPedido[]) : []
  return [...avancos, ...voltas, ...cancelar]
}

export const ehRetrocesso = (de: StatusPedido, para: StatusPedido) => {
  const deIdx = indice(de)
  const paraIdx = indice(para)
  return deIdx >= 0 && paraIdx >= 0 && paraIdx < deIdx
}

export function eventoDeNotificacaoDoStatus(status: StatusPedido): EventoNotificacao | null {
  return (
    (
      {
        CONFIRMADO: "PEDIDO_CONFIRMADO",
        EM_PRODUCAO: "EM_PRODUCAO",
        PRONTO: "PRONTO",
        SAIU_PARA_ENTREGA: "SAIU_PARA_ENTREGA",
        ENTREGUE: "ENTREGUE",
        CANCELADO: "CANCELADO",
      } as Partial<Record<StatusPedido, EventoNotificacao>>
    )[status] ?? null
  )
}

export const ehTerminal = (s: StatusPedido) => s === "ENTREGUE" || s === "CANCELADO"
export const podeEditarItens = (s: StatusPedido) => s === "PENDENTE" || s === "CONFIRMADO"
export const podeCancelar = (s: StatusPedido) => ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO"].includes(s)
