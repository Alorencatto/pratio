import { custoDoPedido, descontoEmCentavos, margemDoPedido, subtotalDoPedido, totalDoPedido } from "@/lib/domain/pedido"

export interface ProdutoDoPedido {
  id: string
  nome: string
  precoVendaCentavos: number
  ativo: boolean
  /** null = genérico; preenchido = personalizado (#167). */
  clienteId?: string | null
  categoriaId?: string | null
  categoria?: { id: string; nome: string } | null
  /** Custo unitário; null quando o papel não vê custo (podeVerCusto). */
  custoTotalCentavos?: number | null
}
export interface ItemDoPedido {
  produtoId: string
  quantidade: number
  observacao?: string
}
export type TipoDeDesconto = "VALOR" | "PERCENTUAL"

export interface TotaisDoPedido {
  subtotal: number
  desconto: number
  taxa: number
  total: number
  /** Custo e margem só existem quando todos os itens têm custo visível. */
  custo: number | null
  margem: number | null
  margemPercent: number | null
}

/**
 * Totais do resumo do pedido com as funções de `lib/domain/pedido.ts` (ADR 0038).
 * A margem é antes das taxas de pagamento: o meio de pagamento só existe depois de criar o pedido.
 */
export function calcularTotaisDoPedido(e: {
  itens: ItemDoPedido[]
  produtos: ProdutoDoPedido[]
  tipoDesconto: TipoDeDesconto
  valorDesconto: number
  tipoEntrega: string
  taxaEntrega: number
}): TotaisDoPedido {
  const linhas = e.itens
    .map((i) => ({ item: i, produto: e.produtos.find((p) => p.id === i.produtoId) }))
    .filter((l) => l.produto && l.item.quantidade > 0)
  const subtotal = linhas.length
    ? subtotalDoPedido(linhas.map((l) => ({ quantidade: l.item.quantidade, precoUnitarioCentavos: l.produto!.precoVendaCentavos })))
    : 0
  const desconto = Math.max(
    0,
    descontoEmCentavos(
      e.tipoDesconto === "VALOR" ? { tipo: "VALOR", centavos: Math.max(0, e.valorDesconto) } : { tipo: "PERCENTUAL", percent: Math.min(100, Math.max(0, e.valorDesconto)) },
      subtotal,
    ),
  )
  const taxa = e.tipoEntrega === "ENTREGA" ? Math.max(0, e.taxaEntrega) : 0
  const total = totalDoPedido(subtotal, desconto, taxa)
  const comCusto = linhas.length > 0 && linhas.every((l) => typeof l.produto!.custoTotalCentavos === "number")
  const custo = comCusto ? custoDoPedido(linhas.map((l) => ({ quantidade: l.item.quantidade, custoUnitarioCentavos: l.produto!.custoTotalCentavos! }))) : null
  const margem = custo === null ? null : margemDoPedido({ total, taxaEntrega: taxa, custo, taxasDePagamento: 0 })
  const receita = total - taxa
  return { subtotal, desconto, taxa, total, custo, margem, margemPercent: margem === null || receita <= 0 ? null : (margem / receita) * 100 }
}
