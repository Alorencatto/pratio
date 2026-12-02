import { clienteFoiAnonimizado } from "@/lib/domain/privacidade-do-cliente"
import { ehRetrocesso, podeTransicionar } from "@/lib/domain/status-pedido"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "./auditoria"
import { movimentarProdutosDoPedido } from "./estoque-produtos"
import type { AtorDoPedido } from "./pedidos"

export async function transicionarStatus(tenantId: string, ator: AtorDoPedido, id: string, para: StatusPedido) {
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id }, select: { status: true, tipoEntrega: true, clienteId: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  const permitido = podeTransicionar(pedido.status, para, pedido.tipoEntrega, ator.papel)
  if (!permitido.ok) throw new ErroDeNegocio(permitido.code === "SEM_PERMISSAO" ? 403 : 409, permitido.code, permitido.motivo)
  const retrocesso = ehRetrocesso(pedido.status, para)
  await db.$transaction(async (tx) => {
    if (retrocesso && pedido.status === "ENTREGUE") {
      const [cliente] = await tx.$queryRaw<{ telefone: string }[]>`SELECT telefone FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${pedido.clienteId} FOR UPDATE`
      if (cliente && clienteFoiAnonimizado(cliente.telefone)) {
        throw new ErroDeNegocio(409, "CLIENTE_ANONIMIZADO", "Pedidos de clientes anonimizados não podem ser reabertos.")
      }
    }
    const mudado = await tx.pedido.updateMany({ where: { id, status: pedido.status }, data: { status: para } })
    if (mudado.count === 0) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
    if (pedido.status === "EM_PRODUCAO" && para === "PRONTO") {
      await movimentarProdutosDoPedido(tx, tenantId, ator.userId, id, false)
    }
    if (pedido.status === "PRONTO" && para === "EM_PRODUCAO") {
      await movimentarProdutosDoPedido(tx, tenantId, ator.userId, id, true)
    }
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "STATUS", statusAnterior: pedido.status, statusNovo: para, descricao: retrocesso ? "Status revertido" : undefined, userId: ator.userId } })
    if (para === "SAIU_PARA_ENTREGA") await tx.entrega.upsert({ where: { pedidoId: id }, create: { tenantId, pedidoId: id, status: "EM_ROTA", saiuEm: new Date() }, update: { status: "EM_ROTA", saiuEm: new Date(), entregueEm: null } })
    if (para === "ENTREGUE" && pedido.tipoEntrega === "ENTREGA") await tx.entrega.upsert({ where: { pedidoId: id }, create: { tenantId, pedidoId: id, status: "ENTREGUE", saiuEm: new Date(), entregueEm: new Date() }, update: { status: "ENTREGUE", entregueEm: new Date() } })
    // Voltar de "saiu para entrega" desfaz a saída; reabrir um entregue já foi tratado acima (volta a EM_ROTA).
    if (retrocesso && pedido.status === "SAIU_PARA_ENTREGA" && para === "PRONTO") await tx.entrega.updateMany({ where: { pedidoId: id }, data: { status: "AGUARDANDO", saiuEm: null } })
  })
  if (retrocesso && pedido.status === "ENTREGUE") await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "REABRIR", antes: { status: pedido.status }, depois: { status: para } })
}
