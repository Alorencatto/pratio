import type { MetodoPagamento } from "@/lib/generated/prisma/enums"

export interface ItemFinanceiroPedido { quantidade: number; precoUnitarioCentavos: number }
export function subtotalDoPedido(itens: ItemFinanceiroPedido[]): number {
  if (!itens.length) throw new Error("O pedido precisa ter ao menos um item.")
  if (itens.some((i) => i.quantidade <= 0 || i.precoUnitarioCentavos < 0)) throw new Error("Quantidade e preço inválidos.")
  return itens.reduce((s, i) => s + Math.round(i.quantidade * i.precoUnitarioCentavos), 0)
}
export type EntradaDesconto = { tipo: "VALOR"; centavos: number } | { tipo: "PERCENTUAL"; percent: number }
export function descontoEmCentavos(entrada: EntradaDesconto, subtotal: number): number {
  const valor = entrada.tipo === "VALOR" ? entrada.centavos : Math.round(subtotal * entrada.percent / 100)
  if (valor < 0) throw new Error("O desconto não pode ser negativo.")
  return Math.min(valor, subtotal)
}
export function totalDoPedido(subtotal: number, desconto: number, taxaEntrega: number): number {
  if (subtotal < 0 || desconto < 0 || desconto > subtotal || taxaEntrega < 0) throw new Error("Valores do pedido inválidos.")
  return subtotal - desconto + taxaEntrega
}
export function descontoExigeAprovacao(desconto: number, subtotal: number, limitePercent: number): boolean {
  return desconto * 10000 > limitePercent * 100 * subtotal
}
export function custoDoPedido(itens: { quantidade: number; custoUnitarioCentavos: number }[]): number {
  return itens.reduce((s, i) => s + Math.round(i.quantidade * i.custoUnitarioCentavos), 0)
}
export function margemDoPedido(e: {
  total: number
  taxaEntrega: number
  custo: number
  taxasDePagamento: number
  taxasCanalCentavos?: number
}): number {
  return e.total - e.taxaEntrega - e.taxasDePagamento - (e.taxasCanalCentavos ?? 0) - e.custo
}
export function taxasDePagamento(pagamentos: { metodo: MetodoPagamento; valorCentavos: number }[], taxas: { pixPercent: number; cartaoPercent: number }): number {
  return pagamentos.reduce((s, p) => s + Math.round(p.valorCentavos * (p.metodo === "PIX" ? taxas.pixPercent : p.metodo === "CARTAO" ? taxas.cartaoPercent : 0) / 100), 0)
}
