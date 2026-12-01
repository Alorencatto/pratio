import { statusPagamentoDoPedido } from "@/lib/domain/pagamento"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { registrarEventoProduto } from "@/lib/services/eventos-produto"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

type AtorPedido = { userId: string; papel: PapelMembro }
async function recalcularStatus(tx: Parameters<Parameters<ReturnType<typeof prismaDoTenant>["$transaction"]>[0]>[0], tenantId: string, pedidoId: string, total: number) {
  const pagamentos = await tx.pagamento.findMany({ where: { pedidoId }, select: { valorCentavos: true, status: true } })
  const statusPagamento = statusPagamentoDoPedido(total, pagamentos)
  await tx.pedido.update({ where: { id: pedidoId }, data: { statusPagamento } })
  return statusPagamento
}
export async function registrarPagamento(tenantId: string, ator: AtorPedido, pedidoId: string, dados: { metodo: "PIX" | "DINHEIRO" | "CARTAO" | "TRANSFERENCIA" | "OUTRO"; valorCentavos: number; pagoEm?: string }) {
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id: pedidoId }, select: { id: true, totalCentavos: true, status: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  if (pedido.status === "CANCELADO") throw new ErroDeNegocio(409, "PEDIDO_CANCELADO", "Não é possível registrar pagamento em pedido cancelado.")
  const result = await db.$transaction(async (tx) => {
    const confirmados = await tx.pagamento.findMany({ where: { pedidoId, status: "CONFIRMADO" }, select: { valorCentavos: true } })
    const saldo = Math.max(0, pedido.totalCentavos - confirmados.reduce((s, p) => s + p.valorCentavos, 0))
    if (dados.valorCentavos > saldo) throw new ErroDeNegocio(422, "VALOR_ACIMA_DO_SALDO", "O valor do pagamento é maior que o saldo do pedido.")
    const pagamento = await tx.pagamento.create({ data: { tenantId, pedidoId, metodo: dados.metodo, valorCentavos: dados.valorCentavos, status: "CONFIRMADO", pagoEm: dados.pagoEm ? new Date(dados.pagoEm) : new Date(), registradoPorId: ator.userId } })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId, tipo: "PAGAMENTO", descricao: `Pagamento de ${dados.valorCentavos} centavos registrado`, userId: ator.userId } })
    const statusPagamento = await recalcularStatus(tx, tenantId, pedidoId, pedido.totalCentavos)
    return { pagamento, statusPagamento }
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pagamento", entidadeId: result.pagamento.id, acao: "STATUS_PAGAMENTO", depois: { status: "CONFIRMADO", valorCentavos: dados.valorCentavos } })
  if (result.statusPagamento === "PAGO") {
    await registrarEventoProduto({
      tenantId,
      userId: ator.userId,
      evento: "pedido_pago",
      entidadeId: `pedido:${pedidoId}:pago`,
      canal: "web",
      metadados: { metodo: dados.metodo },
    })
  }
  return result
}
export async function estornarPagamento(tenantId: string, ator: AtorPedido, pedidoId: string, pagamentoId: string, motivo: string) {
  if (!["DONO", "GERENTE"].includes(ator.papel)) throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Somente Dono ou Gerente pode estornar pagamentos.")
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id: pedidoId }, select: { totalCentavos: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  const pagamento = await db.pagamento.findFirst({ where: { id: pagamentoId, pedidoId } })
  if (!pagamento) throw naoEncontrado("Pagamento")
  if (pagamento.status !== "CONFIRMADO") throw new ErroDeNegocio(409, "PAGAMENTO_NAO_ESTORNAVEL", "Somente pagamentos confirmados podem ser estornados.")
  const statusPagamento = await db.$transaction(async (tx) => {
    await tx.pagamento.update({ where: { id: pagamentoId }, data: { status: "ESTORNADO" } })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId, tipo: "PAGAMENTO", descricao: `Pagamento estornado: ${motivo}`, userId: ator.userId } })
    return recalcularStatus(tx, tenantId, pedidoId, pedido.totalCentavos)
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pagamento", entidadeId: pagamentoId, acao: "STATUS_PAGAMENTO", antes: { status: pagamento.status }, depois: { status: "ESTORNADO", motivo } })
  return { statusPagamento }
}
export async function aplicarDesconto(tenantId: string, ator: AtorPedido, pedidoId: string, entrada: { tipo: "VALOR"; centavos: number } | { tipo: "PERCENTUAL"; percent: number }, motivo: string) {
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id: pedidoId }, select: { status: true, subtotalCentavos: true, taxaEntregaCentavos: true, descontoCentavos: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  if (["ENTREGUE", "CANCELADO"].includes(pedido.status)) throw new ErroDeNegocio(409, "PEDIDO_TERMINAL", "Não é possível alterar o desconto de um pedido encerrado.")
  const desconto = Math.min(pedido.subtotalCentavos, entrada.tipo === "VALOR" ? entrada.centavos : Math.round(pedido.subtotalCentavos * entrada.percent / 100))
  const config = await db.configFinanceira.findUnique({ where: { tenantId }, select: { limiteDescontoPercent: true } })
  const limite = config?.limiteDescontoPercent.toNumber() ?? 10
  if (desconto * 10000 > limite * 100 * pedido.subtotalCentavos && !["DONO", "GERENTE"].includes(ator.papel)) throw new ErroDeNegocio(403, "DESCONTO_ACIMA_DO_LIMITE", "O desconto ultrapassa o limite do seu perfil.")
  const totalCentavos = pedido.subtotalCentavos - desconto + pedido.taxaEntregaCentavos
  await db.$transaction(async (tx) => {
    const atual = await tx.pedido.updateMany({ where: { id: pedidoId, status: pedido.status }, data: { descontoCentavos: desconto, descontoMotivo: motivo, totalCentavos } })
    if (!atual.count) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O pedido mudou em outra sessão. Atualize a página.")
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId, tipo: "EDICAO", descricao: `Desconto atualizado: ${motivo}`, userId: ator.userId } })
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: pedidoId, acao: "DESCONTO", antes: { descontoCentavos: pedido.descontoCentavos }, depois: { descontoCentavos: desconto, motivo } })
  return { descontoCentavos: desconto, totalCentavos }
}
