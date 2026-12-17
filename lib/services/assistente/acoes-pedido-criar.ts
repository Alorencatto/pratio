import type { ContextoAssistente } from "@/lib/auth/assistente"
import { formatarReais } from "@/lib/domain/rotulos"
import type { DadosCriarPedido } from "@/lib/schemas/pedido"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { conferirAgendaDoPedido } from "@/lib/services/agenda"
import { criarPedido } from "@/lib/services/pedidos"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  type AtorAcao,
  type EntradaAcao,
  gravarAcao,
  marcaViaCanal,
} from "./acoes-nucleo"

export type PreviaDeCriarPedido = {
  dados: DadosCriarPedido
  clienteNome: string
  itens: { produtoId: string; nome: string; quantidade: number; precoUnitarioCentavos: number }[]
  subtotalCentavos: number
  totalCentavos: number
  avisos: { code: string; mensagem: string }[]
  texto: string
}

function dadosDaEntrada(entrada: Extract<EntradaAcao, { tipo: "PEDIDO_CRIAR" }>): DadosCriarPedido {
  return {
    clienteId: entrada.parametros.clienteId,
    itens: entrada.parametros.itens,
    tipoEntrega: entrada.parametros.tipoEntrega,
    dataEntrega: entrada.parametros.dataEntrega,
    taxaEntregaCentavos: entrada.parametros.taxaEntregaCentavos,
    enderecoEntrega: entrada.parametros.enderecoEntrega ?? null,
    janelaInicio: entrada.parametros.janelaInicio,
    janelaFim: entrada.parametros.janelaFim,
    desconto: entrada.parametros.desconto,
    descontoMotivo: entrada.parametros.descontoMotivo,
    observacoes: entrada.parametros.observacoes,
    confirmarAoCriar: entrada.parametros.confirmarAoCriar ?? false,
  }
}

function descontoCentavos(
  desconto: DadosCriarPedido["desconto"],
  subtotal: number,
): number {
  if (!desconto) return 0
  if (desconto.tipo === "VALOR") return Math.min(desconto.centavos, subtotal)
  return Math.round((subtotal * desconto.percent) / 100)
}

export async function prepararCriacaoPedido(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "PEDIDO_CRIAR" }>,
  chavePreparo: string,
  agora: Date,
) {
  const dados = dadosDaEntrada(entrada)
  const cliente = await tx.cliente.findFirst({
    where: { id: dados.clienteId, ativo: true },
    select: { id: true, nome: true },
  })
  if (!cliente) throw naoEncontrado("Cliente")

  const ids = [...new Set(dados.itens.map((i) => i.produtoId))]
  const produtos = await tx.produto.findMany({
    where: { id: { in: ids }, ativo: true },
    select: { id: true, nome: true, precoVendaCentavos: true },
  })
  if (produtos.length !== ids.length) throw naoEncontrado("Um ou mais produtos ativos")
  const porId = new Map(produtos.map((p) => [p.id, p]))

  const itens = dados.itens.map((item) => {
    const produto = porId.get(item.produtoId)!
    return {
      produtoId: item.produtoId,
      nome: produto.nome,
      quantidade: item.quantidade,
      precoUnitarioCentavos: produto.precoVendaCentavos,
    }
  })
  const subtotalCentavos = itens.reduce((s, i) => s + i.precoUnitarioCentavos * i.quantidade, 0)
  const totalCentavos = Math.max(
    0,
    subtotalCentavos - descontoCentavos(dados.desconto, subtotalCentavos) + dados.taxaEntregaCentavos,
  )

  const avisos = await conferirAgendaDoPedido(ctx.tenantId, {
    data: dados.dataEntrega,
    itens: dados.itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })),
  }, agora, tx)

  const linhasItens = itens.map(
    (i) => `· ${i.quantidade}× ${i.nome} (${formatarReais(i.precoUnitarioCentavos * i.quantidade)})`,
  )
  const linhasAvisos = avisos.length
    ? ["Avisos da agenda (serão aceitos na confirmação):", ...avisos.map((a) => `· ${a.mensagem}`)]
    : []
  const previa: PreviaDeCriarPedido = {
    dados: { ...dados, aceitarAvisos: true },
    clienteNome: cliente.nome,
    itens,
    subtotalCentavos,
    totalCentavos,
    avisos,
    texto: [
      `Criar pedido para ${cliente.nome}.`,
      `${dados.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"} em ${dados.dataEntrega}.`,
      ...linhasItens,
      `Total estimado ${formatarReais(totalCentavos)}.`,
      ...linhasAvisos,
      dados.confirmarAoCriar ? "O pedido nascerá CONFIRMADO." : "O pedido nascerá PENDENTE.",
      "Confirma?",
    ].join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

/** Confirma fora da tx da ação: `criarPedido` abre transação própria. */
export async function concluirCriacaoPedidoStandalone(
  ctx: ContextoAssistente,
  ator: AtorAcao,
  acao: { id: string; previa: unknown },
  agora: Date,
) {
  const previa = acao.previa as PreviaDeCriarPedido
  const pedido = await criarPedido(ctx.tenantId, { userId: ator.userId, papel: ator.papel }, previa.dados)
  const marca = marcaViaCanal(ctx.canal, ctx.nomeUsuario)
  const resultado = {
    status: "EXECUTADA" as const,
    pedidoId: pedido.id,
    numero: pedido.numero,
    texto: `Pedido #${pedido.numero} criado${marca ? ` (${marca})` : ""}.`,
    ...(marca ? { marca } : {}),
  }
  await prismaDoTenant(ctx.tenantId).acaoAssistente.update({
    where: { id: acao.id },
    data: { status: "EXECUTADA", resultado, executadaEm: agora },
  })
  return resultado
}

export function rejeitarDesfazerCriacaoPedido(): never {
  throw conflito("ACAO_SEM_DESFAZER", "Criação de pedido não pode ser desfeita pelo assistente. Cancele o pedido no painel.")
}
