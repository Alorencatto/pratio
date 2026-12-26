import type { UnidadeBase } from "@/lib/domain/conversao-unidades"
import type { ISODateString } from "@/lib/domain/datas"
import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"
import type { ColunaDoQuadroDeProducao, PedidoOrigemDoCartao } from "@/lib/domain/producao-quadro"

/**
 * Folha de impressão da produção (RF-511 / D93): só o necessário para a cozinha
 * trabalhar de pé — produtos, quantidades, insumos do dia e pedidos de origem.
 * Custo só entra quando já veio no quadro (Dono/Gerente, D50); a Cozinha nunca o recebe.
 */

export interface PedidoNaFolha {
  id: string
  numero: number
  clienteNome: string | null
  quantidade: number
}

export interface InsumoNaFolha {
  nome: string
  unidade: UnidadeBase
  quantidade: number
}

export interface PreparoNaFolha {
  nome: string
  modoPreparo: string | null
  tempoPreparoMin: number | null
}

/** Ficha técnica já projetada sem custo (a mesma que alimenta o painel e o modo foco). */
export interface FichaParaFolha {
  insumos: readonly { nome: string; unidade: UnidadeBase; quantidadePorUnidade: number }[]
  preparos: readonly PreparoNaFolha[]
}

export interface ProdutoNaFolha {
  produtoId: string
  nome: string
  quantidade: number
  custoEstimadoCentavos?: number
  pedidos: PedidoNaFolha[]
  insumos: InsumoNaFolha[]
  preparos: PreparoNaFolha[]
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
  preparos: PreparoConsolidado[]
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

function projetarInsumos(ficha: FichaParaFolha | undefined, quantidade: number): InsumoNaFolha[] {
  return (ficha?.insumos ?? []).map((insumo) => ({
    nome: insumo.nome,
    unidade: insumo.unidade,
    quantidade: insumo.quantidadePorUnidade * quantidade,
  }))
}

function projetarPreparos(ficha: FichaParaFolha | undefined): PreparoNaFolha[] {
  return (ficha?.preparos ?? [])
    .map((preparo) => ({
      nome: preparo.nome,
      modoPreparo: preparo.modoPreparo?.trim() || null,
      tempoPreparoMin: preparo.tempoPreparoMin,
    }))
    .filter((preparo) => preparo.modoPreparo !== null || preparo.tempoPreparoMin !== null)
}

/** Monta a folha a partir do quadro por dia (já projetado por papel). Dias livres saem fora. */
export function montarFolhaDeProducao(
  colunas: readonly ColunaDoQuadroDeProducao[],
  fichas: Readonly<Record<string, FichaParaFolha>> = {},
  opcoes: { incluirPreparo?: boolean } = {},
  preparos: readonly PreparoConsolidado[] = [],
): FolhaDeProducao {
  const incluirPreparo = opcoes.incluirPreparo ?? false
  const dias: DiaNaFolha[] = []
  const pedidosVistos = new Set<string>()
  let totalUnidades = 0
  let custoTotal: number | undefined

  for (const coluna of colunas) {
    if (coluna.ehLivre || coluna.cartoes.length === 0) continue

    const produtos: ProdutoNaFolha[] = coluna.cartoes.map((cartao) => {
      for (const pedido of cartao.pedidos) pedidosVistos.add(pedido.id)
      const ficha = fichas[cartao.produtoId]
      const base: ProdutoNaFolha = {
        produtoId: cartao.produtoId,
        nome: cartao.nome,
        quantidade: cartao.quantidadePlanejada,
        pedidos: cartao.pedidos.map(projetarPedido),
        insumos: projetarInsumos(ficha, cartao.quantidadePlanejada),
        preparos: incluirPreparo ? projetarPreparos(ficha) : [],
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
    preparos: [...preparos],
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
  incluirPreparo?: boolean
}): string {
  const consulta = new URLSearchParams({
    de: periodo.de,
    ate: periodo.ate,
    incluirPendentes: String(periodo.incluirPendentes),
  })
  if (periodo.incluirPreparo) consulta.set("incluirPreparo", "true")
  return `/producao/imprimir?${consulta}`
}
