import type { ISODateString } from "@/lib/domain/datas"
import type { ColunaDoQuadroDeProducao, PedidoOrigemDoCartao } from "@/lib/domain/producao-quadro"

/**
 * Folha de impressão da produção (RF-511 / D93): só o necessário para a cozinha
 * trabalhar de pé — produtos, quantidades e pedidos de origem. Custo só entra
 * quando já veio no quadro (Dono/Gerente, D50); a Cozinha nunca o recebe.
 */

export interface PedidoNaFolha {
  id: string
  numero: number
  clienteNome: string | null
  quantidade: number
}

export interface ProdutoNaFolha {
  produtoId: string
  nome: string
  quantidade: number
  custoEstimadoCentavos?: number
  pedidos: PedidoNaFolha[]
}

export interface DiaNaFolha {
  data: ISODateString
  produtos: ProdutoNaFolha[]
  totalUnidades: number
}

export interface FolhaDeProducao {
  dias: DiaNaFolha[]
  totalUnidades: number
  pedidosDistintos: number
  custoEstimadoCentavos?: number
}

function projetarPedido(pedido: PedidoOrigemDoCartao): PedidoNaFolha {
  return {
    id: pedido.id,
    numero: pedido.numero,
    clienteNome: pedido.clienteNome,
    quantidade: pedido.quantidade,
  }
}

/** Monta a folha a partir do quadro por dia (já projetado por papel). Dias livres saem fora. */
export function montarFolhaDeProducao(colunas: readonly ColunaDoQuadroDeProducao[]): FolhaDeProducao {
  const dias: DiaNaFolha[] = []
  const pedidosVistos = new Set<string>()
  let totalUnidades = 0
  let custoTotal: number | undefined

  for (const coluna of colunas) {
    if (coluna.ehLivre || coluna.cartoes.length === 0) continue

    const produtos: ProdutoNaFolha[] = coluna.cartoes.map((cartao) => {
      for (const pedido of cartao.pedidos) pedidosVistos.add(pedido.id)
      const base: ProdutoNaFolha = {
        produtoId: cartao.produtoId,
        nome: cartao.nome,
        quantidade: cartao.quantidadePlanejada,
        pedidos: cartao.pedidos.map(projetarPedido),
      }
      if (cartao.custoEstimadoCentavos !== undefined) {
        base.custoEstimadoCentavos = cartao.custoEstimadoCentavos
        custoTotal = (custoTotal ?? 0) + cartao.custoEstimadoCentavos
      }
      return base
    })

    totalUnidades += coluna.totalUnidades
    dias.push({
      data: coluna.data,
      produtos,
      totalUnidades: coluna.totalUnidades,
    })
  }

  return {
    dias,
    totalUnidades,
    pedidosDistintos: pedidosVistos.size,
    ...(custoTotal !== undefined ? { custoEstimadoCentavos: custoTotal } : {}),
  }
}

/** Texto de um pedido na folha: "#12 · Ana (4)". */
export function descreverPedidoNaFolha(pedido: PedidoNaFolha): string {
  const cliente = pedido.clienteNome?.trim() || "Sem cliente"
  return `#${pedido.numero} · ${cliente} (${pedido.quantidade})`
}

/** URL da rota enxuta de impressão, com o mesmo período da Produção. */
export function urlDaFolhaDeProducao(periodo: {
  de: ISODateString
  ate: ISODateString
  incluirPendentes: boolean
}): string {
  const consulta = new URLSearchParams({
    de: periodo.de,
    ate: periodo.ate,
    incluirPendentes: String(periodo.incluirPendentes),
  })
  return `/producao/imprimir?${consulta}`
}
