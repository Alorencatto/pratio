import { margemDoPedido, taxasDePagamento } from "@/lib/domain/pedido"
import type { MetodoPagamento } from "@/lib/generated/prisma/enums"

type PagamentoConfirmado = { metodo: MetodoPagamento; valorCentavos: number }
type PedidoDoResumo = { totalCentavos: number; pagamentos: readonly { valorCentavos: number }[] }

export function totalizarResumoFinanceiro(pedidos: readonly PedidoDoResumo[]) {
  let faturamentoCentavos = 0
  let recebidoCentavos = 0
  for (const pedido of pedidos) {
    faturamentoCentavos += pedido.totalCentavos
    const recebido = pedido.pagamentos.reduce((total, pagamento) => total + pagamento.valorCentavos, 0)
    recebidoCentavos += Math.min(recebido, pedido.totalCentavos)
  }
  const quantidadePedidos = pedidos.length
  return {
    faturamentoCentavos, quantidadePedidos, recebidoCentavos,
    ticketMedioCentavos: quantidadePedidos ? Math.round(faturamentoCentavos / quantidadePedidos) : 0,
    aReceberCentavos: faturamentoCentavos - recebidoCentavos,
  }
}

interface LinhaDoPedido {
  produtoId: string
  nomeSnapshot: string
  quantidade: number
  totalCentavos: number
  custoUnitarioCentavos: number
}

interface PedidoDaMargem {
  itens: readonly LinhaDoPedido[]
  pagamentos: PagamentoConfirmado[]
  totalCentavos: number
  descontoCentavos: number
  taxaEntregaCentavos: number
  custoTotalCentavos: number
  taxasCanalCentavos?: number
}

function percentual(margem: number, receita: number) {
  return receita > 0 ? Math.round(margem * 10000 / receita) / 100 : null
}

/** O arredondamento acumulado preserva o total de cada rateio em centavos. */
function ratear(valor: number, pesos: readonly number[]) {
  const total = pesos.reduce((soma, peso) => soma + peso, 0)
  let acumulado = 0
  let anterior = 0
  return pesos.map((peso) => {
    if (!total) return 0
    acumulado += peso
    const arredondado = Number((BigInt(valor) * BigInt(acumulado) * BigInt(2) + BigInt(total)) / (BigInt(2) * BigInt(total)))
    const parcela = arredondado - anterior
    anterior = arredondado
    return parcela
  })
}

export function calcularMargensFinanceiras<T extends PedidoDaMargem>(
  pedidos: readonly T[],
  taxas: { pixPercent: number; cartaoPercent: number },
  identificar: (pedido: T) => { id: string; numero: number; dataEntrega: string },
) {
  const produtos = new Map<string, { id: string; nome: string; quantidade: number; receitaCentavos: number; custoCentavos: number; margemCentavos: number }>()
  const porPedido = pedidos.map((pedido) => {
    const taxasCentavos = taxasDePagamento(pedido.pagamentos, taxas)
    const taxasCanal = pedido.taxasCanalCentavos ?? 0
    const pesos = pedido.itens.map((item) => item.totalCentavos)
    const pesosTaxa = pesos.some((peso) => peso > 0) ? pesos : pedido.itens.map((item) => item.quantidade)
    const descontos = ratear(pedido.descontoCentavos, pesos)
    const taxasPorItem = ratear(taxasCentavos, pesosTaxa)
    const taxasCanalPorItem = ratear(taxasCanal, pesosTaxa)
    pedido.itens.forEach((item, indice) => {
      const receita = item.totalCentavos - descontos[indice]!
      const custo = item.quantidade * item.custoUnitarioCentavos
      const produto = produtos.get(item.produtoId) ?? {
        id: item.produtoId, nome: item.nomeSnapshot, quantidade: 0, receitaCentavos: 0, custoCentavos: 0, margemCentavos: 0,
      }
      produto.quantidade += item.quantidade
      produto.receitaCentavos += receita
      produto.custoCentavos += custo
      produto.margemCentavos += receita - custo - taxasPorItem[indice]! - taxasCanalPorItem[indice]!
      produtos.set(item.produtoId, produto)
    })
    const receitaCentavos = pedido.totalCentavos - pedido.taxaEntregaCentavos
    const margemCentavos = margemDoPedido({
      total: pedido.totalCentavos, taxaEntrega: pedido.taxaEntregaCentavos,
      custo: pedido.custoTotalCentavos, taxasDePagamento: taxasCentavos, taxasCanalCentavos: taxasCanal,
    })
    return {
      ...identificar(pedido), receitaCentavos, custoCentavos: pedido.custoTotalCentavos,
      margemCentavos, margemPercentual: percentual(margemCentavos, receitaCentavos),
    }
  })
  const porProduto = [...produtos.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .map((produto) => ({ ...produto, margemPercentual: percentual(produto.margemCentavos, produto.receitaCentavos) }))
  return { porPedido, porProduto }
}
