import type { StatusPagamento, StatusPagamentoPedido } from "@/lib/generated/prisma/enums"
type Pagamento = { valorCentavos: number; status: StatusPagamento }
export function statusPagamentoDoPedido(total: number, pagamentos: Pagamento[]): StatusPagamentoPedido {
  const confirmados = pagamentos.filter((p) => p.status === "CONFIRMADO").reduce((s, p) => s + p.valorCentavos, 0)
  if (total <= 0 || confirmados >= total) return "PAGO"
  if (confirmados > 0) return "PARCIAL"
  if (pagamentos.length > 0 && pagamentos.every((p) => p.status === "ESTORNADO")) return "ESTORNADO"
  return "PENDENTE"
}
export function saldoDoPedido(total: number, pagamentos: Pagamento[]): number {
  return Math.max(0, total - pagamentos.filter((p) => p.status === "CONFIRMADO").reduce((s, p) => s + p.valorCentavos, 0))
}
