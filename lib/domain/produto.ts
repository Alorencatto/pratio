export type TipoInsumoProduto = "INGREDIENTE" | "EMBALAGEM" | "OUTRO"

export function custoDoProduto(entrada: {
  itensDeInsumo: { tipo: TipoInsumoProduto; custoCentavos: number }[]
  itensDeReceita: { custoCentavos: number }[]
  tempoPreparoMin: number | null
  custoHoraMaoDeObraCentavos: number
  custoIndiretoCentavos: number
}) {
  const custoIngredientes = entrada.itensDeInsumo.filter((item) => item.tipo !== "EMBALAGEM").reduce((soma, item) => soma + item.custoCentavos, 0) + entrada.itensDeReceita.reduce((soma, item) => soma + item.custoCentavos, 0)
  const custoEmbalagem = entrada.itensDeInsumo.filter((item) => item.tipo === "EMBALAGEM").reduce((soma, item) => soma + item.custoCentavos, 0)
  const custoMaoDeObra = ((entrada.tempoPreparoMin ?? 0) / 60) * entrada.custoHoraMaoDeObraCentavos
  const custoDireto = custoIngredientes + custoEmbalagem + custoMaoDeObra
  return {
    custoIngredientes,
    custoEmbalagem,
    custoMaoDeObra,
    custoDireto,
    custoIndireto: entrada.custoIndiretoCentavos,
    custoTotal: custoDireto + entrada.custoIndiretoCentavos,
  }
}

/** Unicidade de nome: genéricos entre si; personalizados só no mesmo cliente (D1 B / #167). */
export function escopoDeNomeDoProduto(clienteId: string | null | undefined): string | null {
  return clienteId ?? null
}

/** Produto personalizado só entra no pedido do mesmo cliente; genérico entra em qualquer (D4 A). */
export function produtoDisponivelParaCliente(
  produtoClienteId: string | null | undefined,
  clienteDoPedidoId: string,
): boolean {
  return produtoClienteId === null || produtoClienteId === undefined || produtoClienteId === clienteDoPedidoId
}

/** Produto com cliente fica fora do cardápio (D4 A; vitrine pública removida na ADR 0059). */
export function produtoPodeIrAoCardapio(produtoClienteId: string | null | undefined): boolean {
  return produtoClienteId === null || produtoClienteId === undefined
}
