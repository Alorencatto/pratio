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

export type ResultadoCriacaoPedido = {
  status: "EXECUTADA"
  pedidoId: string
  numero: number
  texto: string
  marca?: string
}

/** Chave estável para `Pedido.chaveIdempotencia` — evita duplicar em retry/confirmação concorrente. */
export function chaveIdempotenciaCriacaoPedido(acaoId: string) {
  return `assistente:acao:${acaoId}`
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

function ehConflitoDeUnico(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && "code" in erro && String(erro.code) === "P2002"
}

function montarResultado(
  ctx: ContextoAssistente,
  pedido: { id: string; numero: number },
): ResultadoCriacaoPedido {
  const marca = marcaViaCanal(ctx.canal, ctx.nomeUsuario)
  return {
    status: "EXECUTADA",
    pedidoId: pedido.id,
    numero: pedido.numero,
    texto: `Pedido #${pedido.numero} criado${marca ? ` (${marca})` : ""}.`,
    ...(marca ? { marca } : {}),
  }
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

  // Reusa a mesma conexão da ação: em produção o pool tem max=1 (#207 / RF-1307).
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
      dados.confirmarAoCriar
        ? "Este campo não grava o pedido e não substitui pratio_acao_confirmar. true significa que, após a confirmação, o pedido nasce confirmado."
        : "Após a confirmação, o pedido nasce pendente.",
      "Confirma?",
    ].join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

/**
 * Confirma fora da tx da ação: `criarPedido` abre transação própria.
 * Idempotente via `chaveIdempotencia` + update condicional PENDENTE→EXECUTADA.
 */
export async function concluirCriacaoPedidoStandalone(
  ctx: ContextoAssistente,
  ator: AtorAcao,
  acao: { id: string; previa: unknown; status?: string; resultado?: unknown },
  agora: Date,
): Promise<ResultadoCriacaoPedido> {
  const db = prismaDoTenant(ctx.tenantId)
  const atual = await db.acaoAssistente.findFirst({
    where: { id: acao.id },
    select: { id: true, status: true, resultado: true, previa: true },
  })
  if (!atual) throw naoEncontrado("Ação")
  if (atual.status === "EXECUTADA" && atual.resultado && typeof atual.resultado === "object") {
    return atual.resultado as ResultadoCriacaoPedido
  }
  if (atual.status !== "PENDENTE") {
    throw conflito("ACAO_ENCERRADA", "A ação já foi encerrada.")
  }

  const previa = (atual.previa ?? acao.previa) as PreviaDeCriarPedido
  const chave = chaveIdempotenciaCriacaoPedido(acao.id)
  const marca = marcaViaCanal(ctx.canal, ctx.nomeUsuario)

  let pedido: { id: string; numero: number }
  try {
    pedido = await criarPedido(
      ctx.tenantId,
      { userId: ator.userId, papel: ator.papel },
      previa.dados,
      {
        canal: "MANUAL",
        chaveIdempotencia: chave,
        descricaoCriacao: marca ? `Pedido criado (${marca})` : "Pedido criado pelo assistente",
      },
    )
  } catch (erro) {
    if (!ehConflitoDeUnico(erro)) throw erro
    const existente = await db.pedido.findFirst({
      where: { chaveIdempotencia: chave },
      select: { id: true, numero: true },
    })
    if (!existente) throw erro
    pedido = existente
  }

  const resultado = montarResultado(ctx, pedido)
  const marcado = await db.acaoAssistente.updateMany({
    where: { id: acao.id, status: "PENDENTE" },
    data: { status: "EXECUTADA", resultado, executadaEm: agora },
  })
  if (marcado.count === 0) {
    const final = await db.acaoAssistente.findFirst({
      where: { id: acao.id },
      select: { status: true, resultado: true },
    })
    if (final?.status === "EXECUTADA" && final.resultado && typeof final.resultado === "object") {
      return final.resultado as ResultadoCriacaoPedido
    }
  }
  return resultado
}

export function rejeitarDesfazerCriacaoPedido(): never {
  throw conflito("ACAO_SEM_DESFAZER", "Criação de pedido não pode ser desfeita pelo assistente. Cancele o pedido no painel.")
}
