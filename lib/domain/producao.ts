import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { intervaloDaSemana } from "@/lib/domain/pendencias-nutricionais"
import {
  explodirInsumos,
  type CatalogoDeProducao,
  type NecessidadeDeInsumo,
} from "@/lib/domain/explosao-insumos"
import type { StatusPedido } from "@/lib/generated/prisma/enums"

/**
 * Produção planejada (RF-502, seção 10.11, ADR 0014): é a NECESSIDADE a partir dos pedidos,
 * não a quantidade efetivamente produzida (RF-505, F2). Funções puras, sem banco nem HTTP.
 */

/** Status que entram na produção por padrão; `PENDENTE` só com opção explícita; `CANCELADO` nunca. */
export const STATUS_DE_PRODUCAO = ["CONFIRMADO", "EM_PRODUCAO", "PRONTO"] as const satisfies readonly StatusPedido[]

export interface ItemDePedidoParaProducao {
  produtoId: string
  quantidade: number
}

export interface PedidoParaProducao {
  id: string
  status: StatusPedido
  /** Data de calendário da entrega (`@db.Date`), nunca um instante. */
  dataEntrega: ISODateString
  itens: readonly ItemDePedidoParaProducao[]
}

export interface PeriodoDeProducao {
  de: ISODateString
  ate: ISODateString
  /** Inclui pedidos `PENDENTE`. Padrão: não. */
  incluirPendentes?: boolean
}

export interface LinhaDeProducao {
  produtoId: string
  data: ISODateString
  quantidade: number
}

export interface TotalDeProducaoDoProduto {
  produtoId: string
  quantidade: number
  porData: { data: ISODateString; quantidade: number }[]
}

export interface PlanoDeProducao {
  /** IDs dos pedidos considerados, sem repetição, na ordem em que apareceram. */
  pedidosIds: string[]
  linhas: LinhaDeProducao[]
  totaisPorProduto: TotalDeProducaoDoProduto[]
  necessidades: NecessidadeDeInsumo[]
}

/** Maior período (inclusive nas duas pontas) aceito para produção e lista de compras. */
export const PERIODO_MAXIMO_EM_DIAS = 31

const MS_POR_DIA = 86_400_000

function diasDoPeriodo(de: string, ate: string): number {
  const [a1, m1, d1] = de.split("-").map(Number) as [number, number, number]
  const [a2, m2, d2] = ate.split("-").map(Number) as [number, number, number]
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / MS_POR_DIA) + 1
}

/** Sem `de` e `ate` na URL, a tela abre na semana corrente (segunda a domingo). */
export function datasIniciaisDaProducao(hoje: ISODateString, consulta: { de?: string; ate?: string }): { de: ISODateString; ate?: ISODateString } {
  if (!consulta.de && !consulta.ate) {
    const semana = intervaloDaSemana(hoje)
    return { de: semana.inicio, ate: semana.fim }
  }
  return { de: (consulta.de ?? hoje) as ISODateString, ...(consulta.ate ? { ate: consulta.ate as ISODateString } : {}) }
}

export function validarPeriodo({ de, ate }: Pick<PeriodoDeProducao, "de" | "ate">): void {
  if (!ehDataValida(de) || !ehDataValida(ate)) throw new Error("Informe datas válidas no formato AAAA-MM-DD.")
  if (de > ate) throw new Error("A data inicial não pode ser posterior à data final.")
  if (diasDoPeriodo(de, ate) > PERIODO_MAXIMO_EM_DIAS) {
    throw new Error(`O período não pode passar de ${PERIODO_MAXIMO_EM_DIAS} dias.`)
  }
}

function deduplicarPorId(pedidos: readonly PedidoParaProducao[]): PedidoParaProducao[] {
  const vistos = new Set<string>()
  const unicos: PedidoParaProducao[] = []
  for (const pedido of pedidos) {
    if (vistos.has(pedido.id)) continue
    vistos.add(pedido.id)
    unicos.push(pedido)
  }
  return unicos
}

/**
 * Seleciona os pedidos do período por `dataEntrega` (inclusive nas duas pontas) e status.
 * Deduplica pelo ID do pedido (a primeira ocorrência vale); pedidos distintos de conteúdo igual são mantidos.
 */
export function selecionarPedidosDoPeriodo(pedidos: readonly PedidoParaProducao[], periodo: PeriodoDeProducao): PedidoParaProducao[] {
  validarPeriodo(periodo)
  const aceitos = new Set<StatusPedido>(STATUS_DE_PRODUCAO)
  if (periodo.incluirPendentes === true) aceitos.add("PENDENTE")
  return deduplicarPorId(pedidos).filter(
    (pedido) => aceitos.has(pedido.status) && pedido.dataEntrega >= periodo.de && pedido.dataEntrega <= periodo.ate,
  )
}

/** Soma os itens por produto e por data de entrega. Ordena por produto e depois por data. */
export function agregarProducaoPorProdutoEData(pedidos: readonly PedidoParaProducao[]): LinhaDeProducao[] {
  const somas = new Map<string, LinhaDeProducao>()
  for (const pedido of deduplicarPorId(pedidos)) {
    for (const item of pedido.itens) {
      if (!Number.isInteger(item.quantidade) || item.quantidade <= 0) {
        throw new Error(`A quantidade de cada item do pedido ${pedido.id} precisa ser um inteiro maior que zero.`)
      }
      const chave = `${item.produtoId}|${pedido.dataEntrega}`
      const atual = somas.get(chave)
      if (atual) atual.quantidade += item.quantidade
      else somas.set(chave, { produtoId: item.produtoId, data: pedido.dataEntrega, quantidade: item.quantidade })
    }
  }
  return [...somas.values()].sort(
    (a, b) => (a.produtoId < b.produtoId ? -1 : a.produtoId > b.produtoId ? 1 : a.data < b.data ? -1 : a.data > b.data ? 1 : 0),
  )
}

/** Total planejado por produto, com a quebra por data (entrada já ordenada por `agregarProducaoPorProdutoEData`). */
export function totalizarPorProduto(linhas: readonly LinhaDeProducao[]): TotalDeProducaoDoProduto[] {
  const totais = new Map<string, TotalDeProducaoDoProduto>()
  for (const linha of linhas) {
    const total = totais.get(linha.produtoId) ?? { produtoId: linha.produtoId, quantidade: 0, porData: [] }
    total.quantidade += linha.quantidade
    total.porData.push({ data: linha.data, quantidade: linha.quantidade })
    totais.set(linha.produtoId, total)
  }
  return [...totais.values()]
}

/**
 * Fluxo completo da S6.1: seleciona os pedidos do período, soma a produção por produto e data
 * e explode as necessidades brutas de insumos (receitas e sub-receitas incluídas).
 */
export function planejarProducao(
  pedidos: readonly PedidoParaProducao[],
  periodo: PeriodoDeProducao,
  catalogo: CatalogoDeProducao,
): PlanoDeProducao {
  const selecionados = selecionarPedidosDoPeriodo(pedidos, periodo)
  const linhas = agregarProducaoPorProdutoEData(selecionados)
  const totaisPorProduto = totalizarPorProduto(linhas)
  return {
    pedidosIds: selecionados.map((pedido) => pedido.id),
    linhas,
    totaisPorProduto,
    necessidades: explodirInsumos(totaisPorProduto, catalogo),
  }
}
