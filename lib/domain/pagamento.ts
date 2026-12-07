import type { StatusPagamento, StatusPagamentoPedido } from "@/lib/generated/prisma/enums"
type Pagamento = { valorCentavos: number; status: StatusPagamento }
function coberto(total: number, pagamentos: Pagamento[], pagoComPacoteCentavos = 0) {
  const confirmados = pagamentos.filter((p) => p.status === "CONFIRMADO").reduce((s, p) => s + p.valorCentavos, 0)
  return confirmados + Math.max(0, pagoComPacoteCentavos)
}
export function statusPagamentoDoPedido(
  total: number,
  pagamentos: Pagamento[],
  pagoComPacoteCentavos = 0,
): StatusPagamentoPedido {
  const pago = coberto(total, pagamentos, pagoComPacoteCentavos)
  if (total <= 0 || pago >= total) return "PAGO"
  if (pago > 0) return "PARCIAL"
  if (pagamentos.length > 0 && pagamentos.every((p) => p.status === "ESTORNADO")) return "ESTORNADO"
  return "PENDENTE"
}
export function saldoDoPedido(total: number, pagamentos: Pagamento[], pagoComPacoteCentavos = 0): number {
  return Math.max(0, total - coberto(total, pagamentos, pagoComPacoteCentavos))
}
