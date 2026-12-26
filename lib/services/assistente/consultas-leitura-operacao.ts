import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { dataAplicavel } from "@/lib/domain/cardapio"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { PAPEIS_QUE_EDITAM_CATALOGO, podeAcessarProducao, podeVerCusto } from "@/lib/domain/permissoes"
import { formatarReais } from "@/lib/domain/rotulos"
import type { EventoNotificacao } from "@/lib/generated/prisma/enums"
import { naoEncontrado, semPermissao } from "@/lib/http/erros"
import { listarCardapios, obterCardapio } from "@/lib/services/cardapios"
import { listarComparativoDeMercado } from "@/lib/services/compras-mercado-comparativo"
import { obterMarcacoesDoPeriodo } from "@/lib/services/marcacoes-producao"
import { montarMensagem } from "@/lib/services/mensagens-de-pedido"
import { obterOrdemDoDia } from "@/lib/services/ordens-producao"
import { obterPixDoPedido } from "@/lib/services/pix-do-pedido"
import { obterOrdensDoPeriodo } from "@/lib/services/producao-quadro"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

import { exigirModulo, exigirPapel, idDoPedidoPorNumero, serializarMapaPeriodo } from "./consultas-leitura-comum"

export async function consultaOrdemDoDia(ctx: ContextoConsultaAssistente, dataInformada?: ISODateString) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const data = dataInformada ?? hojeNoFuso(ctx.timezone)
  const dados = await obterOrdemDoDia(ctx.tenantId, data)
  return {
    dados: dados ?? { data, ordem: null },
    texto: dados ? `Ordem de produção de ${data}.` : `Não há ordem de produção em ${data}.`,
  }
}

export async function consultaOrdensPeriodo(
  ctx: ContextoConsultaAssistente,
  periodo: { inicio: ISODateString; fim?: ISODateString },
) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const de = periodo.inicio
  const ate = periodo.fim ?? periodo.inicio
  const mapa = await obterOrdensDoPeriodo(ctx.tenantId, { de, ate, incluirPendentes: false })
  const dias = serializarMapaPeriodo(mapa)
  return {
    dados: { de, ate, dias },
    texto: dias.length ? `${dias.length} dia(s) com ordem de produção.` : "Nenhuma ordem neste período.",
  }
}

export async function consultaMarcacoesPeriodo(
  ctx: ContextoConsultaAssistente,
  periodo: { inicio: ISODateString; fim?: ISODateString },
) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  const de = periodo.inicio
  const ate = periodo.fim ?? periodo.inicio
  const mapa = await obterMarcacoesDoPeriodo(ctx.tenantId, { de, ate, incluirPendentes: false })
  const dias = serializarMapaPeriodo(mapa)
  return {
    dados: { de, ate, dias },
    texto: dias.length ? `${dias.length} dia(s) com marcação de produção.` : "Nenhuma marcação neste período.",
  }
}

export async function consultaPixPedido(ctx: ContextoConsultaAssistente, numero: number) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE", "ATENDENTE"])
  const pedidoId = await idDoPedidoPorNumero(ctx.tenantId, numero)
  const dados = await obterPixDoPedido(ctx.tenantId, pedidoId)
  if (!dados) throw naoEncontrado("Pedido")
  const pix = dados.pix ? `Pix copia e cola gerado para o saldo.` : "Sem Pix disponível para este pedido."
  return { dados, texto: `Pedido #${dados.numero}. ${pix}` }
}

export async function consultaMensagemPedido(
  ctx: ContextoConsultaAssistente,
  filtros: { numero: number; evento: EventoNotificacao },
) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE", "ATENDENTE"])
  const pedidoId = await idDoPedidoPorNumero(ctx.tenantId, filtros.numero)
  const dados = await montarMensagem(ctx.tenantId, pedidoId, filtros.evento)
  return { dados: { texto: dados.texto, href: dados.href, destino: dados.destino }, texto: dados.texto }
}

async function cardapioPublicadoNaData(tenantId: string, data: ISODateString) {
  let cursor: string | undefined
  do {
    const lista = await listarCardapios(tenantId, { publicado: "true", limite: 50, ...(cursor ? { cursor } : {}) })
    const encontrado = lista.itens.find(
      (cardapio) => daDataDoBanco(cardapio.dataInicio) <= data && daDataDoBanco(cardapio.dataFim) >= data,
    )
    if (encontrado) return encontrado
    cursor = lista.proximoCursor ?? undefined
  } while (cursor)
  return undefined
}

export async function consultaCardapio(ctx: ContextoConsultaAssistente, dataInformada?: ISODateString) {
  const data = dataInformada ?? hojeNoFuso(ctx.timezone)
  const encontrado = await cardapioPublicadoNaData(ctx.tenantId, data)
  if (!encontrado) {
    return {
      dados: { data, cardapio: null, itens: [] },
      texto: `Nenhum cardápio publicado para ${data}.`,
    }
  }
  const menu = await obterCardapio(ctx.tenantId, encontrado.id)
  if (!menu) {
    return {
      dados: { data, cardapio: null, itens: [] },
      texto: `Nenhum cardápio publicado para ${data}.`,
    }
  }
  const itensDoDia = menu.itens.filter((item) => dataAplicavel(item.data, data))
  const produtoIdsComLimite = itensDoDia
    .filter((item) => item.limiteQuantidade !== null || item.produto.capacidadeDiaria !== null)
    .map((item) => item.produtoId)
  const vendidosPorProduto = new Map<string, number>()
  if (produtoIdsComLimite.length > 0) {
    const soma = await prismaDoTenant(ctx.tenantId).pedidoItem.groupBy({
      by: ["produtoId"],
      where: {
        produtoId: { in: produtoIdsComLimite },
        pedido: { dataEntrega: paraDataDoBanco(data), status: { not: "CANCELADO" } },
      },
      _sum: { quantidade: true },
    })
    for (const row of soma) {
      vendidosPorProduto.set(row.produtoId, row._sum.quantidade ?? 0)
    }
  }
  const itens = itensDoDia.map((item) => {
    const precoVendaCentavos = item.precoCentavos ?? item.produto.precoVendaCentavos
    const limite = item.limiteQuantidade ?? item.produto.capacidadeDiaria
    const vendidos = vendidosPorProduto.get(item.produtoId) ?? 0
    const esgotado = !item.produto.ativo || (limite !== null && vendidos >= limite)
    return {
      produtoId: item.produtoId,
      nome: item.produto.nome,
      precoVendaCentavos,
      precoVenda: formatarReais(precoVendaCentavos),
      rotuloUnidadeVenda: item.produto.rotuloUnidadeVenda,
      esgotado,
    }
  })
  return {
    dados: {
      data,
      cardapio: {
        id: menu.id,
        titulo: menu.titulo,
        tipo: menu.tipo,
        dataInicio: daDataDoBanco(menu.dataInicio),
        dataFim: daDataDoBanco(menu.dataFim),
        mensagemTopo: menu.mensagemTopo,
      },
      itens,
    },
    texto: itens.length
      ? `Cardápio “${menu.titulo}” (${data}): ${itens.length} item(ns).`
      : `Cardápio “${menu.titulo}” (${data}) sem itens para esta data.`,
  }
}

export async function consultaComparativo(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; marca?: string; listaId?: string },
) {
  if (!PAPEIS_QUE_EDITAM_CATALOGO.includes(ctx.papel) || !podeVerCusto(ctx.papel)) {
    throw semPermissao()
  }
  const dados = await listarComparativoDeMercado(ctx.tenantId, {
    busca: filtros.busca,
    marca: filtros.marca,
    listaId: filtros.listaId,
    economia: "false",
    limite: LIMITE_PADRAO_LISTA,
  })
  return {
    dados,
    texto: dados.itens.length
      ? `${dados.itens.length} linha(s) no comparativo de mercado.`
      : "Nenhum item encontrado no comparativo de mercado.",
  }
}
