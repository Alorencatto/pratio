import type { ContextoAssistente } from "@/lib/auth/assistente"
import { formatarReais, ROTULO_METODO_PAGAMENTO, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import { podeTransicionar } from "@/lib/domain/status-pedido"
import type { MetodoPagamento, StatusPedido } from "@/lib/generated/prisma/enums"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { aplicarEstornoDePagamento, aplicarRegistroDePagamento } from "@/lib/services/pagamentos-de-pedido"
import { aplicarTransicaoDeStatus } from "@/lib/services/status-do-pedido"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  type AtorAcao,
  type EntradaAcao,
  type OrigemResolucao,
  gravarAcao,
  marcaViaCanal,
} from "./acoes-nucleo"

type ContextoDeEfeito = {
  tenantId: string
  userId: string
  nomeUsuario: string
  canal?: string | null
  vinculoId?: string | null
  origem: OrigemResolucao
}

type PreviaDeStatus = {
  pedidoId: string
  numero: number
  de: StatusPedido
  para: StatusPedido
  texto: string
}

type PreviaDePagamento = {
  pedidoId: string
  numero: number
  metodo: MetodoPagamento
  valorCentavos: number
  saldoAntesCentavos: number
  statusPedido: StatusPedido
  texto: string
}

export async function prepararStatus(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "PEDIDO_MUDAR_STATUS" }>,
  ator: AtorAcao,
  chavePreparo: string,
  agora: Date,
) {
  const pedido = await tx.pedido.findFirst({
    where: { numero: entrada.parametros.numero },
    select: { id: true, numero: true, status: true, tipoEntrega: true, cliente: { select: { nome: true } } },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  const permitido = podeTransicionar(pedido.status, entrada.parametros.status, pedido.tipoEntrega, ator.papel)
  if (!permitido.ok) throw new ErroDeNegocio(409, permitido.code, permitido.motivo)
  const previa: PreviaDeStatus = {
    pedidoId: pedido.id,
    numero: pedido.numero,
    de: pedido.status,
    para: entrada.parametros.status,
    texto: [
      `Pedido ${pedido.numero} para ${pedido.cliente.nome} (${pedido.tipoEntrega === "ENTREGA" ? "entrega" : "retirada"}).`,
      `${ROTULO_STATUS_PEDIDO[pedido.status]} → ${ROTULO_STATUS_PEDIDO[entrada.parametros.status]}.`,
      "Confirma?",
    ].join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

export async function prepararPagamento(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "PEDIDO_REGISTRAR_PAGAMENTO" }>,
  chavePreparo: string,
  agora: Date,
) {
  const pedido = await tx.pedido.findFirst({
    where: { numero: entrada.parametros.numero },
    select: {
      id: true,
      numero: true,
      status: true,
      totalCentavos: true,
      cliente: { select: { nome: true } },
      pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } },
    },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  if (pedido.status === "CANCELADO") {
    throw new ErroDeNegocio(409, "PEDIDO_CANCELADO", "Não é possível registrar pagamento em pedido cancelado.")
  }
  const saldoAntesCentavos = Math.max(0, pedido.totalCentavos - pedido.pagamentos.reduce((s, p) => s + p.valorCentavos, 0))
  if (entrada.parametros.valorCentavos > saldoAntesCentavos) {
    throw new ErroDeNegocio(422, "VALOR_ACIMA_DO_SALDO", "O valor do pagamento é maior que o saldo do pedido.")
  }
  const previa: PreviaDePagamento = {
    pedidoId: pedido.id,
    numero: pedido.numero,
    metodo: entrada.parametros.metodo,
    valorCentavos: entrada.parametros.valorCentavos,
    saldoAntesCentavos,
    statusPedido: pedido.status,
    texto: [
      `Pedido ${pedido.numero} para ${pedido.cliente.nome}.`,
      `Registrar ${formatarReais(entrada.parametros.valorCentavos)} via ${ROTULO_METODO_PAGAMENTO[entrada.parametros.metodo]}.`,
      `Saldo atual ${formatarReais(saldoAntesCentavos)}.`,
      "Confirma?",
    ].join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

export async function concluirStatus(
  tx: TransacaoDoTenant,
  ctx: ContextoDeEfeito,
  ator: AtorAcao,
  acao: { id: string; previa: unknown; resultado?: unknown },
  desfazer: boolean,
  agora: Date,
) {
  const previa = acao.previa as PreviaDeStatus
  const pedido = await tx.pedido.findFirst({ where: { id: previa.pedidoId }, select: { status: true } })
  const esperado = desfazer ? previa.para : previa.de
  const destino = desfazer ? previa.de : previa.para
  if (!pedido || pedido.status !== esperado) {
    if (!desfazer) await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status: "FALHOU" } })
    return "PREVIA_DESATUALIZADA_PEDIDO" as const
  }
  const marca = ctx.origem === "ASSISTENTE" ? marcaViaCanal(ctx.canal, ctx.nomeUsuario) : undefined
  await aplicarTransicaoDeStatus(tx, ctx.tenantId, ator, previa.pedidoId, destino, {
    descricaoExtra: marca,
  })
  const status = desfazer ? "DESFEITA" : "EXECUTADA"
  const resultado = {
    status,
    pedidoId: previa.pedidoId,
    numero: previa.numero,
    de: esperado,
    para: destino,
    texto: desfazer
      ? `Pedido ${previa.numero} voltou para ${ROTULO_STATUS_PEDIDO[destino]}.`
      : `Pedido ${previa.numero} atualizado para ${ROTULO_STATUS_PEDIDO[destino]}.`,
    ...(desfazer && ctx.origem === "PAINEL" ? { desfeitaVia: "painel" as const } : {}),
  }
  await tx.auditLog.create({ data: {
    tenantId: ctx.tenantId, userId: ctx.userId, entidade: "Pedido", entidadeId: previa.pedidoId,
    acao: desfazer ? "DESFAZER_STATUS" : "STATUS",
    antes: { status: esperado },
    depois: {
      status: destino,
      origem: ctx.origem,
      canal: ctx.canal ?? null,
      vinculoId: ctx.vinculoId ?? null,
      acaoId: acao.id,
    },
  } })
  await tx.acaoAssistente.update({
    where: { id: acao.id },
    data: desfazer
      ? {
        status,
        resultado: {
          ...(acao.resultado && typeof acao.resultado === "object" ? acao.resultado as object : {}),
          ...resultado,
        },
      }
      : { status, resultado, executadaEm: agora },
  })
  return resultado
}

export async function concluirPagamento(
  tx: TransacaoDoTenant,
  ctx: ContextoDeEfeito,
  ator: AtorAcao,
  acao: { id: string; previa: unknown; resultado: unknown },
  desfazer: boolean,
  agora: Date,
) {
  const previa = acao.previa as PreviaDePagamento
  const marca = ctx.origem === "ASSISTENTE" ? marcaViaCanal(ctx.canal, ctx.nomeUsuario) : undefined
  if (desfazer) {
    const resultado = acao.resultado as { pagamentoId?: string } | null
    if (!resultado?.pagamentoId) throw conflito("ACAO_INDISPONIVEL", "Esta ação expirou ou já foi encerrada.")
    const pedido = await tx.pedido.findFirst({ where: { id: previa.pedidoId }, select: { totalCentavos: true } })
    if (!pedido) throw naoEncontrado("Pedido")
    await aplicarEstornoDePagamento(
      tx,
      ctx.tenantId,
      ator,
      previa.pedidoId,
      resultado.pagamentoId,
      ctx.origem === "PAINEL" ? "Desfeito no painel" : "Desfeito pelo assistente",
      pedido.totalCentavos,
      { descricaoExtra: marca },
    )
    const status = "DESFEITA" as const
    const saida = {
      status,
      pedidoId: previa.pedidoId,
      numero: previa.numero,
      pagamentoId: resultado.pagamentoId,
      texto: `Pagamento do pedido ${previa.numero} desfeito.`,
      ...(ctx.origem === "PAINEL" ? { desfeitaVia: "painel" as const } : {}),
    }
    await tx.auditLog.create({ data: {
      tenantId: ctx.tenantId, userId: ctx.userId, entidade: "Pagamento", entidadeId: resultado.pagamentoId,
      acao: "DESFAZER_PAGAMENTO",
      antes: { status: "CONFIRMADO" },
      depois: {
        status: "ESTORNADO",
        origem: ctx.origem,
        canal: ctx.canal ?? null,
        vinculoId: ctx.vinculoId ?? null,
        acaoId: acao.id,
      },
    } })
    await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status, resultado: saida } })
    return saida
  }

  const pedido = await tx.pedido.findFirst({
    where: { id: previa.pedidoId },
    select: {
      status: true,
      totalCentavos: true,
      pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } },
    },
  })
  const saldoAtual = pedido
    ? Math.max(0, pedido.totalCentavos - pedido.pagamentos.reduce((s, p) => s + p.valorCentavos, 0))
    : -1
  if (!pedido || pedido.status !== previa.statusPedido || saldoAtual !== previa.saldoAntesCentavos) {
    await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status: "FALHOU" } })
    return "PREVIA_DESATUALIZADA_PAGAMENTO" as const
  }
  const registrado = await aplicarRegistroDePagamento(
    tx,
    ctx.tenantId,
    ator,
    previa.pedidoId,
    { metodo: previa.metodo, valorCentavos: previa.valorCentavos },
    { totalCentavos: pedido.totalCentavos, status: pedido.status },
    { descricaoExtra: marca },
  )
  const status = "EXECUTADA" as const
  const resultado = {
    status,
    pedidoId: previa.pedidoId,
    numero: previa.numero,
    pagamentoId: registrado.pagamento.id,
    statusPagamento: registrado.statusPagamento,
    texto: `Pagamento de ${formatarReais(previa.valorCentavos)} registrado no pedido ${previa.numero}.`,
  }
  await tx.auditLog.create({ data: {
    tenantId: ctx.tenantId, userId: ctx.userId, entidade: "Pagamento", entidadeId: registrado.pagamento.id,
    acao: "STATUS_PAGAMENTO",
    depois: {
      status: "CONFIRMADO",
      valorCentavos: previa.valorCentavos,
      origem: ctx.origem,
      canal: ctx.canal ?? null,
      vinculoId: ctx.vinculoId ?? null,
      acaoId: acao.id,
      ...(registrado.statusPagamento === "PAGO" ? { eventoProduto: "pedido_pago", pedidoId: previa.pedidoId } : {}),
    },
  } })
  await tx.acaoAssistente.update({
    where: { id: acao.id }, data: { status, resultado, executadaEm: agora },
  })
  return resultado
}
