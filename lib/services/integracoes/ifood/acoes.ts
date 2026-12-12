import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { criarClienteIfood } from "@/lib/integrations/ifood/cliente-ifood"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import type { AtorDoPedido } from "@/lib/services/pedidos"

export { segundosRestantesParaConfirmarIfood as segundosRestantesParaConfirmar } from "@/lib/domain/status-ifood"

async function pedidoIfoodDoTenant(tenantId: string, id: string) {
  const pedido = await prismaDoTenant(tenantId).pedido.findFirst({
    where: { id, canal: "IFOOD" },
    select: { id: true, idExterno: true, status: true, createdAt: true, tipoEntrega: true },
  })
  if (!pedido?.idExterno) throw naoEncontrado("Pedido iFood")
  return pedido
}

export async function confirmarPedidoIfood(tenantId: string, ator: AtorDoPedido, id: string) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  if (pedido.status !== "PENDENTE") {
    throw new ErroDeNegocio(409, "STATUS_INVALIDO", "Só pedidos pendentes podem ser confirmados no iFood.")
  }
  await criarClienteIfood().confirmar(pedido.idExterno!)
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: id,
    acao: "IFOOD_CONFIRMAR",
    depois: { orderId: pedido.idExterno },
  })
  return { ok: true as const, aguardandoEvento: true as const }
}

export async function iniciarPreparoIfood(tenantId: string, ator: AtorDoPedido, id: string) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  await criarClienteIfood().iniciarPreparo(pedido.idExterno!)
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: id,
    acao: "IFOOD_INICIAR_PREPARO",
  })
  return { ok: true as const, aguardandoEvento: true as const }
}

export async function marcarProntoIfood(tenantId: string, ator: AtorDoPedido, id: string) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  await criarClienteIfood().prontoParaRetirada(pedido.idExterno!)
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: id,
    acao: "IFOOD_PRONTO",
  })
  return { ok: true as const, aguardandoEvento: true as const }
}

export async function despacharPedidoIfood(tenantId: string, ator: AtorDoPedido, id: string) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  if (pedido.tipoEntrega !== "ENTREGA") {
    throw new ErroDeNegocio(409, "SEM_ENTREGA", "Despacho só se aplica a pedidos de entrega própria.")
  }
  await criarClienteIfood().despachar(pedido.idExterno!)
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: id,
    acao: "IFOOD_DESPACHAR",
  })
  return { ok: true as const, aguardandoEvento: true as const }
}

export async function cancelarPedidoIfood(
  tenantId: string,
  ator: AtorDoPedido,
  id: string,
  motivo: { cancellationCode: string; reason?: string },
) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  await criarClienteIfood().pedirCancelamento(pedido.idExterno!, motivo)
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Pedido",
    entidadeId: id,
    acao: "IFOOD_CANCELAR",
    depois: motivo,
  })
  return { ok: true as const, aguardandoEvento: true as const }
}

export async function listarMotivosCancelamentoIfood(tenantId: string, id: string) {
  const pedido = await pedidoIfoodDoTenant(tenantId, id)
  return criarClienteIfood().motivosCancelamento(pedido.idExterno!)
}
