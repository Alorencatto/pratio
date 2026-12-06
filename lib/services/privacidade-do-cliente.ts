import { randomBytes } from "node:crypto"

import { clienteFoiAnonimizado, PREFIXO_CLIENTE_ANONIMIZADO } from "@/lib/domain/privacidade-do-cliente"
import { Prisma } from "@/lib/generated/prisma/client"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { travarRecorrencia } from "@/lib/services/recorrencias"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function anonimizarCliente(tenantId: string, userId: string, clienteId: string) {
  const db = prismaDoTenant(tenantId)
  return db.$transaction(async (tx) => {
    await travarRecorrencia(tx, tenantId)
    await tx.$queryRaw`SELECT id FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${clienteId} FOR UPDATE`
    const cliente = await tx.cliente.findFirst({ where: { id: clienteId }, select: { telefone: true } })
    if (!cliente) throw naoEncontrado("Cliente")
    if (clienteFoiAnonimizado(cliente.telefone)) return { ok: true }
    const pedidos = await tx.pedido.findMany({ where: { clienteId }, select: { id: true, status: true } })
    if (pedidos.some(({ status }) => !["ENTREGUE", "CANCELADO"].includes(status))) {
      throw conflito("CLIENTE_COM_PEDIDOS_ABERTOS", "Finalize ou cancele os pedidos em aberto antes de anonimizar o cliente.")
    }
    const pedidoIds = pedidos.map(({ id }) => id)
    await tx.cliente.update({ where: { id: clienteId }, data: {
      nome: "Cliente anonimizado", telefone: `${PREFIXO_CLIENTE_ANONIMIZADO}${clienteId}`, email: null,
      documento: null, observacoes: null, tags: [], consentimentoLgpdEm: null, aceitaMarketing: false, ativo: false,
    } })
    await tx.clienteEndereco.deleteMany({ where: { clienteId } })
    await tx.clientePerfilNutricional.deleteMany({ where: { clienteId } })
    await tx.assinaturaCliente.updateMany({ where: { clienteId }, data: { nome: "Assinatura anonimizada", ativa: false, enderecoId: null, proximaGeracaoEm: null, encerradaEm: new Date() } })
    await tx.notificacaoLog.deleteMany({ where: { OR: [{ clienteId }, { pedidoId: { in: pedidoIds } }] } })
    await tx.pedidoItem.updateMany({ where: { pedidoId: { in: pedidoIds } }, data: { observacao: null } })
    await tx.pedidoEvento.updateMany({ where: { pedidoId: { in: pedidoIds } }, data: { descricao: null } })
    await tx.entrega.updateMany({ where: { pedidoId: { in: pedidoIds } }, data: { observacao: null } })
    // D5 A (#167): o produto continua existindo, mas perde o vínculo com o dado pessoal.
    const produtosDoCliente = await tx.produto.findMany({ where: { clienteId }, select: { id: true } })
    await tx.produto.updateMany({ where: { clienteId }, data: { clienteId: null } })
    for (const produto of produtosDoCliente) {
      await tx.auditLog.create({ data: {
        tenantId, userId, entidade: "Produto", entidadeId: produto.id, acao: "DESVINCULAR_CLIENTE_ANONIMIZADO",
        antes: { clienteId }, depois: { clienteId: null },
      } })
    }
    await tx.auditLog.updateMany({
      where: { entidade: "Pedido", entidadeId: { in: pedidoIds }, acao: { in: ["CANCELAR", "DESCONTO"] } },
      data: { antes: Prisma.DbNull, depois: Prisma.DbNull },
    })
    for (const { id } of pedidos) {
      await tx.pedido.update({ where: { id }, data: {
        enderecoEntrega: Prisma.DbNull, observacoes: null, descontoMotivo: null, canceladoMotivo: null,
        publicToken: randomBytes(24).toString("base64url"),
      } })
    }
    await tx.auditLog.create({ data: {
      tenantId, userId, entidade: "Cliente", entidadeId: clienteId, acao: "ANONIMIZAR_CLIENTE",
    } })
    return { ok: true }
  })
}
