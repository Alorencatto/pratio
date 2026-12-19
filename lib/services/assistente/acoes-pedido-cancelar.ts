import type { ContextoAssistente } from "@/lib/auth/assistente"
import { ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import { podeCancelar } from "@/lib/domain/status-pedido"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { cancelarPedidoNaTransacao } from "@/lib/services/pedidos-manutencao"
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

type PreviaDeCancelamento = {
  pedidoId: string
  numero: number
  de: StatusPedido
  motivo: string
  texto: string
}

export async function prepararCancelamentoPedido(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "PEDIDO_CANCELAR" }>,
  chavePreparo: string,
  agora: Date,
) {
  const pedido = await tx.pedido.findFirst({
    where: { numero: entrada.parametros.numero },
    select: {
      id: true,
      numero: true,
      status: true,
      canal: true,
      cliente: { select: { nome: true } },
    },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  if (pedido.canal === "IFOOD") {
    throw new ErroDeNegocio(
      409,
      "CONTROLADO_PELO_CANAL",
      "Cancelamento de pedido iFood deve ser feito pela ação do canal (ou pelo app iFood).",
    )
  }
  if (!podeCancelar(pedido.status)) {
    throw new ErroDeNegocio(409, "CANCELAMENTO_NAO_PERMITIDO", "Este pedido não pode mais ser cancelado.")
  }
  const previa: PreviaDeCancelamento = {
    pedidoId: pedido.id,
    numero: pedido.numero,
    de: pedido.status,
    motivo: entrada.parametros.motivo,
    texto: [
      `Cancelar o pedido ${pedido.numero} de ${pedido.cliente.nome}.`,
      `Status atual: ${ROTULO_STATUS_PEDIDO[pedido.status]}.`,
      `Motivo: ${entrada.parametros.motivo}.`,
      "Confirma? O estoque de produto pronto e os pacotes são estornados quando aplicável.",
    ].join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

export async function concluirCancelamentoPedido(
  tx: TransacaoDoTenant,
  ctx: ContextoDeEfeito,
  ator: AtorAcao,
  acao: { id: string; previa: unknown; resultado?: unknown },
  desfazer: boolean,
  agora: Date,
) {
  if (desfazer) {
    throw conflito("ACAO_SEM_DESFAZER", "Cancelamento de pedido não pode ser desfeito pelo assistente.")
  }
  const previa = acao.previa as PreviaDeCancelamento
  const pedido = await tx.pedido.findFirst({ where: { id: previa.pedidoId }, select: { status: true } })
  if (!pedido || pedido.status !== previa.de) {
    await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status: "FALHOU" } })
    return "PREVIA_DESATUALIZADA_PEDIDO" as const
  }
  const marca = ctx.origem === "ASSISTENTE" ? marcaViaCanal(ctx.canal, ctx.nomeUsuario) : undefined
  const motivo = marca ? `${previa.motivo} · ${marca}` : previa.motivo
  await cancelarPedidoNaTransacao(
    tx,
    ctx.tenantId,
    ator,
    previa.pedidoId,
    motivo,
    { statusEsperado: previa.de },
  )
  const resultado = {
    status: "EXECUTADA" as const,
    pedidoId: previa.pedidoId,
    numero: previa.numero,
    de: previa.de,
    para: "CANCELADO" as const,
    texto: `Pedido ${previa.numero} cancelado.`,
  }
  await tx.auditLog.create({
    data: {
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      entidade: "Pedido",
      entidadeId: previa.pedidoId,
      acao: "CANCELAR",
      antes: { status: previa.de },
      depois: {
        status: "CANCELADO",
        motivo: previa.motivo,
        origem: ctx.origem,
        canal: ctx.canal ?? null,
        vinculoId: ctx.vinculoId ?? null,
        acaoId: acao.id,
      },
    },
  })
  await tx.acaoAssistente.update({
    where: { id: acao.id },
    data: { status: "EXECUTADA", resultado, executadaEm: agora },
  })
  return resultado
}

export function rejeitarDesfazerCancelamentoPedido(): never {
  throw conflito("ACAO_SEM_DESFAZER", "Cancelamento de pedido não pode ser desfeito pelo assistente.")
}
