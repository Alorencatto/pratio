import type {
  CanalPedido,
  MetodoPagamento,
  OrigemCliente,
  StatusEntrega,
  StatusPagamentoPedido,
  StatusPedido,
  TipoProduto,
} from "@/lib/generated/prisma/enums"

import { paraDataDoBanco, type ISODateString } from "./datas"

export const ROTULO_STATUS_PEDIDO: Record<StatusPedido, string> = {
  PENDENTE: "Pendente",
  CONFIRMADO: "Confirmado",
  EM_PRODUCAO: "Em produção",
  PRONTO: "Pronto",
  SAIU_PARA_ENTREGA: "Saiu para entrega",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
}

/** Verbo do botão que leva o pedido ao status. "Cancelado" nunca vira botão de avanço (RF-408). */
export const ACAO_PARA_STATUS: Record<Exclude<StatusPedido, "PENDENTE" | "CANCELADO">, string> = {
  CONFIRMADO: "Confirmar pedido",
  EM_PRODUCAO: "Iniciar produção",
  PRONTO: "Marcar como pronto",
  SAIU_PARA_ENTREGA: "Saiu para entrega",
  ENTREGUE: "Marcar como entregue",
}

export const ROTULO_STATUS_PAGAMENTO: Record<StatusPagamentoPedido, string> = {
  PENDENTE: "Não pago",
  PARCIAL: "Pago em parte",
  PAGO: "Pago",
  ESTORNADO: "Estornado",
}

export const ROTULO_METODO_PAGAMENTO: Record<MetodoPagamento, string> = {
  PIX: "Pix",
  DINHEIRO: "Dinheiro",
  CARTAO: "Cartão",
  TRANSFERENCIA: "Transferência",
  OUTRO: "Outro",
}

export const ROTULO_TIPO_PRODUTO: Record<TipoProduto, string> = {
  MARMITA: "Marmita",
  DOCE: "Doce",
  SALGADO: "Salgado",
  BEBIDA: "Bebida",
  KIT: "Kit",
  OUTRO: "Outro",
}

export const ROTULO_ORIGEM_CLIENTE: Record<OrigemCliente, string> = {
  VITRINE: "Vitrine",
  MANUAL: "Manual",
  WHATSAPP: "WhatsApp",
  INDICACAO: "Indicação",
}

export const ROTULO_CANAL_PEDIDO: Record<CanalPedido, string> = {
  MANUAL: "Manual",
  VITRINE: "Vitrine",
  WHATSAPP: "WhatsApp",
  ASSINATURA: "Assinatura",
}

export const ROTULO_STATUS_ENTREGA: Record<StatusEntrega, string> = {
  AGUARDANDO: "Aguardando saída",
  EM_ROTA: "Em rota",
  ENTREGUE: "Entregue",
  FALHOU: "Não entregue",
}

/** Valores aceitos por `StatusDot` (`success`, `warning`, `error`, `accent`, `neutral`). */
export type CorDeStatus = "neutral" | "accent" | "warning" | "success" | "error"

export function corDoStatus(status: StatusPedido): CorDeStatus {
  if (status === "CANCELADO") return "error"
  if (status === "ENTREGUE") return "success"
  if (status === "PENDENTE") return "warning"
  return "accent"
}

export function corDoStatusEntrega(status: StatusEntrega): CorDeStatus {
  if (status === "FALHOU") return "error"
  if (status === "ENTREGUE") return "success"
  if (status === "EM_ROTA") return "accent"
  return "warning"
}

const dataCurta = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

const DIA_MS = 86_400_000

/** "Hoje", "Amanhã", "Ontem" ou "qua., 9 de dez.". `hoje` vem de `hojeNoFuso(tenant.timezone)`. */
export function dataAmigavel(iso: ISODateString, hoje: ISODateString): string {
  const diferenca = Math.round((paraDataDoBanco(iso).getTime() - paraDataDoBanco(hoje).getTime()) / DIA_MS)
  if (diferenca === 0) return "Hoje"
  if (diferenca === 1) return "Amanhã"
  if (diferenca === -1) return "Ontem"
  return dataCurta.format(paraDataDoBanco(iso))
}

export function formatarPercentual(percentual: number, casasDecimais = 1): string {
  return `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: casasDecimais, maximumFractionDigits: casasDecimais }).format(percentual)}%`
}

export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)
}
