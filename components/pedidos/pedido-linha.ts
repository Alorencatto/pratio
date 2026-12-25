import type { StatusPagamentoPedido, StatusPedido } from "@/lib/generated/prisma/enums"
import {
  ACAO_PARA_STATUS,
  corDoStatus,
  formatarReais,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import { ehRetrocesso } from "@/lib/domain/status-pedido"

/** Pedido como a listagem (`GET /api/v1/pedidos`) devolve, usado pela tabela e pelo kanban (RF-402). */
export interface PedidoLinha {
  id: string
  numero: number
  dataEntrega: string
  status: StatusPedido
  statusPagamento: StatusPagamentoPedido
  tipoEntrega: string
  canal?: string
  criadoViaMcp?: boolean
  idExterno?: string | null
  taxasCanalCentavos?: number
  itensExternosPendentes?: unknown
  createdAt?: string | Date
  totalCentavos: number
  cliente: { nome: string; telefone?: string }
  itens: { id: string; nomeSnapshot: string; quantidade: number }[]
}

export interface PaginaDePedidos {
  itens: PedidoLinha[]
  proximoCursor: string | null
}

export const STATUS_DO_PEDIDO: { value: StatusPedido; label: string }[] = (
  ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE", "CANCELADO"] as const
).map((value) => ({ value, label: ROTULO_STATUS_PEDIDO[value] }))

export const rotuloDoStatus = (status: StatusPedido) => ROTULO_STATUS_PEDIDO[status] ?? status

export function rotuloDoAvanco(status: StatusPedido): string | null {
  if (status === "PENDENTE" || status === "CANCELADO") return null
  return ACAO_PARA_STATUS[status]
}

const ACAO_CURTA_PARA_STATUS: Record<Exclude<StatusPedido, "PENDENTE" | "CANCELADO">, string> = {
  CONFIRMADO: "Confirmar",
  EM_PRODUCAO: "Produzir",
  PRONTO: "Pronto",
  SAIU_PARA_ENTREGA: "Em rota",
  ENTREGUE: "Entregue",
}

/** Rótulo curto para caber sem truncamento na coluna Ações da tabela de pedidos. */
export function rotuloCurtoDoAvanco(status: StatusPedido): string | null {
  if (status === "PENDENTE" || status === "CANCELADO") return null
  return ACAO_CURTA_PARA_STATUS[status]
}

/** Texto do item de menu que leva o pedido a outro status: "Voltar para …" quando é um passo para trás. */
export const rotuloDaMudanca = (de: StatusPedido, para: StatusPedido) =>
  `${ehRetrocesso(de, para) ? "Voltar" : "Mover"} para ${rotuloDoStatus(para).toLocaleLowerCase("pt-BR")}`

export const REAIS = formatarReais

/** `2026-12-02` vira `02/12/2026` sem passar por `Date` (seção 21.8). */
export const dataBR = (iso: string) => iso.split("-").reverse().join("/")

export const varianteDoStatus = corDoStatus

export function varianteDoPagamento(status: string): "neutral" | "warning" | "success" | "error" {
  if (status === "PAGO") return "success"
  if (status === "PARCIAL") return "warning"
  if (status === "ESTORNADO") return "error"
  return "neutral"
}

/** Duas primeiras linhas do pedido, para o card e a tabela caberem num relance. */
export function resumoDosItens(itens: readonly { nomeSnapshot: string; quantidade: number }[]): string {
  if (itens.length === 0) return "Sem itens"
  const visiveis = itens.slice(0, 2).map((item) => `${item.quantidade}× ${item.nomeSnapshot}`)
  const resto = itens.length - visiveis.length
  return resto > 0 ? `${visiveis.join(", ")} e mais ${resto}` : visiveis.join(", ")
}

export const ROTULO_DO_PAGAMENTO: Record<string, string> = ROTULO_STATUS_PAGAMENTO
