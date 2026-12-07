import { statusPagamentoDoPedido } from "@/lib/domain/pagamento"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

type AtorPedido = { userId: string; papel: PapelMembro }
type DadosPagamento = { metodo: "PIX" | "DINHEIRO" | "CARTAO" | "TRANSFERENCIA" | "OUTRO"; valorCentavos: number; pagoEm?: string }

async function recalcularStatus(tx: TransacaoDoTenant, tenantId: string, pedidoId: string, total: number) {
  const [pagamentos, pedido] = await Promise.all([
    tx.pagamento.findMany({ where: { pedidoId }, select: { valorCentavos: true, status: true } }),
    tx.pedido.findFirst({ where: { id: pedidoId }, select: { pagoComPacoteCentavos: true } }),
  ])
  const statusPagamento = statusPagamentoDoPedido(total, pagamentos, pedido?.pagoComPacoteCentavos ?? 0)
  await tx.pedido.update({ where: { id: pedidoId }, data: { statusPagamento } })
  return statusPagamento
}

export async function aplicarRegistroDePagamento(
  tx: TransacaoDoTenant,
  tenantId: string,
  ator: AtorPedido,
  pedidoId: string,
  dados: DadosPagamento,
  pedido: { totalCentavos: number; status: string },
  opcoes?: { descricaoExtra?: string },
) {
  if (pedido.status === "CANCELADO") {
    throw new ErroDeNegocio(409, "PEDIDO_CANCELADO", "Não é possível registrar pagamento em pedido cancelado.")
  }
  const [confirmados, pedidoAtual] = await Promise.all([
    tx.pagamento.findMany({ where: { pedidoId, status: "CONFIRMADO" }, select: { valorCentavos: true } }),
    tx.pedido.findFirstOrThrow({ where: { id: pedidoId }, select: { totalCentavos: true, pagoComPacoteCentavos: true } }),
  ])
  const saldo = Math.max(
    0,
    pedidoAtual.totalCentavos
      - confirmados.reduce((s, p) => s + p.valorCentavos, 0)
      - pedidoAtual.pagoComPacoteCentavos,
  )
  if (dados.valorCentavos > saldo) {
    throw new ErroDeNegocio(422, "VALOR_ACIMA_DO_SALDO", "O valor do pagamento é maior que o saldo do pedido.")
  }
  const pagamento = await tx.pagamento.create({
    data: {
      tenantId,
      pedidoId,
      metodo: dados.metodo,
      valorCentavos: dados.valorCentavos,
      status: "CONFIRMADO",
      pagoEm: dados.pagoEm ? new Date(dados.pagoEm) : new Date(),
      registradoPorId: ator.userId,
    },
  })
  const descricao = [
    `Pagamento de ${dados.valorCentavos} centavos registrado`,
    opcoes?.descricaoExtra,
  ].filter(Boolean).join(" · ")
  await tx.pedidoEvento.create({
    data: {
      tenantId,
      pedidoId,
      tipo: "PAGAMENTO",
      descricao,
      userId: ator.userId,
    },
  })
  const statusPagamento = await recalcularStatus(tx, tenantId, pedidoId, pedido.totalCentavos)
  return { pagamento, statusPagamento }
}

export async function aplicarEstornoDePagamento(
  tx: TransacaoDoTenant,
  tenantId: string,
  ator: AtorPedido,
  pedidoId: string,
  pagamentoId: string,
  motivo: string,
  totalCentavos: number,
  opcoes?: { descricaoExtra?: string },
) {
  if (!["DONO", "GERENTE"].includes(ator.papel)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Somente Dono ou Gerente pode estornar pagamentos.")
  }
  const pagamento = await tx.pagamento.findFirst({ where: { id: pagamentoId, pedidoId } })
  if (!pagamento) throw naoEncontrado("Pagamento")
  if (pagamento.status !== "CONFIRMADO") {
    throw new ErroDeNegocio(409, "PAGAMENTO_NAO_ESTORNAVEL", "Somente pagamentos confirmados podem ser estornados.")
  }
  await tx.pagamento.update({ where: { id: pagamentoId }, data: { status: "ESTORNADO" } })
  const descricao = [
    `Pagamento estornado: ${motivo}`,
    opcoes?.descricaoExtra,
  ].filter(Boolean).join(" · ")
  await tx.pedidoEvento.create({
    data: {
      tenantId,
      pedidoId,
      tipo: "PAGAMENTO",
      descricao,
      userId: ator.userId,
    },
  })
  const statusPagamento = await recalcularStatus(tx, tenantId, pedidoId, totalCentavos)
  return { statusPagamento, antes: pagamento.status }
}

export async function registrarPagamento(tenantId: string, ator: AtorPedido, pedidoId: string, dados: DadosPagamento) {
  const db = prismaDoTenant(tenantId)
  const pedido = await db.pedido.findFirst({ where: { id: pedidoId }, select: { id: true, totalCentavos: true, status: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  const result = await db.$transaction((tx) => aplicarRegistroDePagamento(tx, tenantId, ator, pedidoId, dados, pedido))
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pagamento",
    entidadeId: result.pagamento.id,
    acao: "STATUS_PAGAMENTO",
    depois: {
      status: "CONFIRMADO",
      valorCentavos: dados.valorCentavos,
      ...(result.statusPagamento === "PAGO" ? { eventoProduto: "pedido_pago", canal: "MANUAL", pedidoId } : {}),
    },
  })
  return result
}

export async function estornarPagamento(tenantId: string, ator: AtorPedido, pedidoId: string, pagamentoId: string, motivo: string) {
  const db = prismaDoTenant(tenantId)
  const pedido = await db.pedido.findFirst({ where: { id: pedidoId }, select: { totalCentavos: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  const result = await db.$transaction((tx) =>
    aplicarEstornoDePagamento(tx, tenantId, ator, pedidoId, pagamentoId, motivo, pedido.totalCentavos),
  )
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pagamento",
    entidadeId: pagamentoId,
    acao: "STATUS_PAGAMENTO",
    antes: { status: result.antes },
    depois: { status: "ESTORNADO", motivo },
  })
  return { statusPagamento: result.statusPagamento }
}

export async function aplicarDesconto(
  tenantId: string,
  ator: AtorPedido,
  pedidoId: string,
  entrada: { tipo: "VALOR"; centavos: number } | { tipo: "PERCENTUAL"; percent: number },
  motivo: string,
) {
  const db = prismaDoTenant(tenantId)
  const pedido = await db.pedido.findFirst({
    where: { id: pedidoId },
    select: { status: true, subtotalCentavos: true, taxaEntregaCentavos: true, descontoCentavos: true },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  if (["ENTREGUE", "CANCELADO"].includes(pedido.status)) {
    throw new ErroDeNegocio(409, "PEDIDO_TERMINAL", "Não é possível alterar o desconto de um pedido encerrado.")
  }
  const desconto = Math.min(
    pedido.subtotalCentavos,
    entrada.tipo === "VALOR" ? entrada.centavos : Math.round((pedido.subtotalCentavos * entrada.percent) / 100),
  )
  const config = await db.configFinanceira.findUnique({ where: { tenantId }, select: { limiteDescontoPercent: true } })
  const limite = config?.limiteDescontoPercent.toNumber() ?? 10
  if (desconto * 10000 > limite * 100 * pedido.subtotalCentavos && !["DONO", "GERENTE"].includes(ator.papel)) {
    throw new ErroDeNegocio(403, "DESCONTO_ACIMA_DO_LIMITE", "O desconto ultrapassa o limite do seu perfil.")
  }
  const totalCentavos = pedido.subtotalCentavos - desconto + pedido.taxaEntregaCentavos
  await db.$transaction(async (tx) => {
    const atual = await tx.pedido.updateMany({
      where: { id: pedidoId, status: pedido.status },
      data: { descontoCentavos: desconto, descontoMotivo: motivo, totalCentavos },
    })
    if (!atual.count) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O pedido mudou em outra sessão. Atualize a página.")
    await tx.pedidoEvento.create({
      data: { tenantId, pedidoId, tipo: "EDICAO", descricao: `Desconto atualizado: ${motivo}`, userId: ator.userId },
    })
  })
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: pedidoId,
    acao: "DESCONTO",
    antes: { descontoCentavos: pedido.descontoCentavos },
    depois: { descontoCentavos: desconto, motivo },
  })
  return { descontoCentavos: desconto, totalCentavos }
}
