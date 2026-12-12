import { clienteFoiAnonimizado } from "@/lib/domain/privacidade-do-cliente"
import { STATUS_SO_POR_EVENTO_IFOOD } from "@/lib/domain/status-ifood"
import { ehRetrocesso, podeTransicionar, STATUS_COM_ESTOQUE_BAIXADO } from "@/lib/domain/status-pedido"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "./auditoria"
import { movimentarProdutosDoPedido } from "./estoque-produtos"
import type { AtorDoPedido } from "./pedidos"

const STATUS_PRE_ROTA: ReadonlySet<StatusPedido> = new Set([
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
])

export async function aplicarTransicaoDeStatus(
  tx: TransacaoDoTenant,
  tenantId: string,
  ator: AtorDoPedido,
  id: string,
  para: StatusPedido,
  opcoes?: { descricaoExtra?: string; origemCanal?: boolean },
) {
  const pedido = await tx.pedido.findFirst({
    where: { id },
    select: { status: true, tipoEntrega: true, clienteId: true, canal: true },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  if (
    pedido.canal === "IFOOD" &&
    !opcoes?.origemCanal &&
    STATUS_SO_POR_EVENTO_IFOOD.has(para)
  ) {
    throw new ErroDeNegocio(
      409,
      "CONTROLADO_PELO_CANAL",
      "Este status do pedido iFood só muda quando o canal confirma o evento.",
    )
  }
  const permitido = podeTransicionar(pedido.status, para, pedido.tipoEntrega, ator.papel)
  if (!permitido.ok) {
    throw new ErroDeNegocio(permitido.code === "SEM_PERMISSAO" ? 403 : 409, permitido.code, permitido.motivo)
  }
  const retrocesso = ehRetrocesso(pedido.status, para)
  const baixavaEstoque = STATUS_COM_ESTOQUE_BAIXADO.has(pedido.status)
  const baixaraEstoque = STATUS_COM_ESTOQUE_BAIXADO.has(para)

  if (retrocesso && pedido.status === "ENTREGUE") {
    const [cliente] = await tx.$queryRaw<{ telefone: string }[]>`SELECT telefone FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${pedido.clienteId} FOR UPDATE`
    if (cliente && clienteFoiAnonimizado(cliente.telefone)) {
      throw new ErroDeNegocio(409, "CLIENTE_ANONIMIZADO", "Pedidos de clientes anonimizados não podem ser reabertos.")
    }
  }
  const mudado = await tx.pedido.updateMany({ where: { id, status: pedido.status }, data: { status: para } })
  if (mudado.count === 0) {
    throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
  }
  if (!baixavaEstoque && baixaraEstoque) {
    await movimentarProdutosDoPedido(tx, tenantId, ator.userId, id, false)
  }
  if (baixavaEstoque && !baixaraEstoque) {
    await movimentarProdutosDoPedido(tx, tenantId, ator.userId, id, true)
  }
  const descricao = [retrocesso ? "Status revertido" : undefined, opcoes?.descricaoExtra]
    .filter(Boolean)
    .join(" · ") || undefined
  await tx.pedidoEvento.create({
    data: {
      tenantId,
      pedidoId: id,
      tipo: "STATUS",
      statusAnterior: pedido.status,
      statusNovo: para,
      descricao,
      userId: ator.userId,
    },
  })
  if (para === "SAIU_PARA_ENTREGA") {
    await tx.entrega.upsert({
      where: { pedidoId: id },
      create: { tenantId, pedidoId: id, status: "EM_ROTA", saiuEm: new Date() },
      update: { status: "EM_ROTA", saiuEm: new Date(), entregueEm: null },
    })
  }
  if (para === "ENTREGUE" && pedido.tipoEntrega === "ENTREGA") {
    await tx.entrega.upsert({
      where: { pedidoId: id },
      create: { tenantId, pedidoId: id, status: "ENTREGUE", saiuEm: new Date(), entregueEm: new Date() },
      update: { status: "ENTREGUE", entregueEm: new Date() },
    })
  }
  if ((pedido.status === "SAIU_PARA_ENTREGA" || pedido.status === "ENTREGUE") && STATUS_PRE_ROTA.has(para)) {
    await tx.entrega.updateMany({
      where: { pedidoId: id },
      data: { status: "AGUARDANDO", saiuEm: null, entregueEm: null },
    })
  }
  return { de: pedido.status, para, retrocesso }
}

export async function transicionarStatus(tenantId: string, ator: AtorDoPedido, id: string, para: StatusPedido) {
  const resultado = await prismaDoTenant(tenantId).$transaction((tx) => aplicarTransicaoDeStatus(tx, tenantId, ator, id, para))
  if (resultado.retrocesso && resultado.de === "ENTREGUE") {
    await registrarAuditoria({
      tenantId,
      userId: ator.userId,
      entidade: "Pedido",
      entidadeId: id,
      acao: "REABRIR",
      antes: { status: resultado.de },
      depois: { status: resultado.para },
    })
  }
}
