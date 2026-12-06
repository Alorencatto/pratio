import type { ISODateString } from "@/lib/domain/datas"
import { somarDias } from "@/lib/domain/datas"
import { STATUS_COM_ESTOQUE_BAIXADO } from "@/lib/domain/status-pedido"
import type { StatusOrdemProducao, StatusPedido } from "@/lib/generated/prisma/enums"

/**
 * Quadro de produção por dia com progresso (RF-502/RF-505, #145).
 * Funções puras, sem banco nem HTTP.
 */

export interface PedidoOrigemDoCartao {
  id: string
  numero: number
  status: StatusPedido
  clienteNome: string | null
  quantidade: number
}

export type FonteDoProgresso = "pedidos" | "ordem" | "marcacao"

export interface CartaoDoQuadroDeProducao {
  produtoId: string
  nome: string
  data: ISODateString
  quantidadePlanejada: number
  quantidadeConcluida: number
  unidadesEmPedidosProntos: number
  fonteProgresso: FonteDoProgresso
  divergente: boolean
  textoProgresso: string
  custoEstimadoCentavos?: number
  pedidos: PedidoOrigemDoCartao[]
}

export interface ColunaDoQuadroDeProducao {
  data: ISODateString
  ehHoje: boolean
  ehLivre: boolean
  totalUnidades: number
  cartoes: CartaoDoQuadroDeProducao[]
}

export interface PedidoParaQuadro {
  id: string
  numero: number
  status: StatusPedido
  dataEntrega: ISODateString
  clienteNome?: string | null
  itens: readonly { produtoId: string; quantidade: number }[]
}

export interface OrdemPorProdutoNoDia {
  qtdeProduzida: number
  status: StatusOrdemProducao
}

/** Lista todas as datas de calendário entre `de` e `ate` (inclusive). */
export function listarDatasDoPeriodo(de: ISODateString, ate: ISODateString): ISODateString[] {
  const datas: ISODateString[] = []
  let atual = de
  while (atual <= ate) {
    datas.push(atual)
    atual = somarDias(atual, 1)
  }
  return datas
}

function formatarTextoProgresso(
  fonte: FonteDoProgresso,
  quantidadeConcluida: number,
  quantidadePlanejada: number,
  unidadesEmPedidosProntos: number,
  divergente: boolean,
): string {
  if (fonte === "ordem") {
    const base = `${quantidadeConcluida} de ${quantidadePlanejada} unidades na ordem de produção`
    return divergente ? `${base} · ${unidadesEmPedidosProntos} em pedidos prontos` : base
  }
  if (fonte === "marcacao") {
    return `${quantidadeConcluida} de ${quantidadePlanejada} unidades marcadas como produzidas`
  }
  return `${unidadesEmPedidosProntos} de ${quantidadePlanejada} unidades em pedidos prontos`
}

/**
 * Monta as colunas do quadro por dia (uma coluna por data do período, incluindo dias livres).
 * Prioridade do progresso: ordem (Estoque) → marcação leve (RF-509) → pedidos prontos.
 */
export function montarQuadroPorDia(entrada: {
  periodo: { de: ISODateString; ate: ISODateString }
  hoje: ISODateString
  pedidos: readonly PedidoParaQuadro[]
  produtos: ReadonlyMap<string, { id: string; nome: string; custoTotalCentavos?: number }>
  ordensPorData?: ReadonlyMap<ISODateString, ReadonlyMap<string, OrdemPorProdutoNoDia>>
  /** Quantidade marcada por produto em cada data (só sem Estoque / RF-509). */
  marcacoesPorData?: ReadonlyMap<ISODateString, ReadonlyMap<string, number>>
  verCusto?: boolean
}): ColunaDoQuadroDeProducao[] {
  const datas = listarDatasDoPeriodo(entrada.periodo.de, entrada.periodo.ate)
  const agrupado = new Map<
    string,
    {
      data: ISODateString
      produtoId: string
      quantidadePlanejada: number
      unidadesEmPedidosProntos: number
      pedidosPorId: Map<string, PedidoOrigemDoCartao>
    }
  >()

  for (const pedido of entrada.pedidos) {
    if (pedido.dataEntrega < entrada.periodo.de || pedido.dataEntrega > entrada.periodo.ate) continue
    const estaPronto = STATUS_COM_ESTOQUE_BAIXADO.has(pedido.status)
    for (const item of pedido.itens) {
      const chave = `${pedido.dataEntrega}|${item.produtoId}`
      let grupo = agrupado.get(chave)
      if (!grupo) {
        grupo = {
          data: pedido.dataEntrega,
          produtoId: item.produtoId,
          quantidadePlanejada: 0,
          unidadesEmPedidosProntos: 0,
          pedidosPorId: new Map(),
        }
        agrupado.set(chave, grupo)
      }
      grupo.quantidadePlanejada += item.quantidade
      if (estaPronto) grupo.unidadesEmPedidosProntos += item.quantidade

      const existente = grupo.pedidosPorId.get(pedido.id)
      if (existente) {
        existente.quantidade += item.quantidade
      } else {
        grupo.pedidosPorId.set(pedido.id, {
          id: pedido.id,
          numero: pedido.numero,
          status: pedido.status,
          clienteNome: pedido.clienteNome ?? null,
          quantidade: item.quantidade,
        })
      }
    }
  }

  return datas.map((data) => {
    const ordemDoDia = entrada.ordensPorData?.get(data)
    const cartoes: CartaoDoQuadroDeProducao[] = []

    for (const grupo of agrupado.values()) {
      if (grupo.data !== data) continue
      const produto = entrada.produtos.get(grupo.produtoId)
      const itemOrdem = ordemDoDia?.get(grupo.produtoId)
      const quantidadeMarcada = entrada.marcacoesPorData?.get(data)?.get(grupo.produtoId)
      let fonteProgresso: FonteDoProgresso = "pedidos"
      let quantidadeConcluida = grupo.unidadesEmPedidosProntos
      if (itemOrdem) {
        fonteProgresso = "ordem"
        quantidadeConcluida = itemOrdem.qtdeProduzida
      } else if (quantidadeMarcada !== undefined) {
        fonteProgresso = "marcacao"
        quantidadeConcluida = quantidadeMarcada
      }
      const divergente = Boolean(itemOrdem && itemOrdem.qtdeProduzida !== grupo.unidadesEmPedidosProntos)
      const pedidosOrdenados = [...grupo.pedidosPorId.values()].sort((a, b) => a.numero - b.numero)

      cartoes.push({
        produtoId: grupo.produtoId,
        nome: produto?.nome ?? "Produto",
        data,
        quantidadePlanejada: grupo.quantidadePlanejada,
        quantidadeConcluida,
        unidadesEmPedidosProntos: grupo.unidadesEmPedidosProntos,
        fonteProgresso,
        divergente,
        textoProgresso: formatarTextoProgresso(
          fonteProgresso,
          quantidadeConcluida,
          grupo.quantidadePlanejada,
          grupo.unidadesEmPedidosProntos,
          divergente,
        ),
        ...(entrada.verCusto && produto?.custoTotalCentavos !== undefined
          ? { custoEstimadoCentavos: Math.round(grupo.quantidadePlanejada * produto.custoTotalCentavos) }
          : {}),
        pedidos: pedidosOrdenados,
      })
    }

    cartoes.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    const totalUnidades = cartoes.reduce((soma, c) => soma + c.quantidadePlanejada, 0)

    return {
      data,
      ehHoje: data === entrada.hoje,
      ehLivre: cartoes.length === 0,
      totalUnidades,
      cartoes,
    }
  })
}
