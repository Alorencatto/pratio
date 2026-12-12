import type { ClienteIfood } from "@/lib/integrations/ifood/cliente-ifood"
import { criarClienteIfood } from "@/lib/integrations/ifood/cliente-ifood"
import { prisma } from "@/lib/prisma"
import { deveAplicarStatusIfood, statusDoEventoIfood } from "@/lib/domain/status-ifood"
import { cancelarPedido } from "@/lib/services/pedidos"
import { aplicarTransicaoDeStatus } from "@/lib/services/status-do-pedido"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import {
  type EventoIfoodNormalizado,
  marcarEventoProcessado,
} from "@/lib/services/integracoes/ifood/ingerir-evento"
import { criarPedidoDePlaced } from "@/lib/services/integracoes/ifood/criar-pedido-ifood"

async function resolverConexao(merchantId: string | undefined) {
  if (!merchantId) return null
  return prisma.conexaoCanalVenda.findUnique({
    where: { canal_merchantIdExterno: { canal: "IFOOD", merchantIdExterno: merchantId } },
    select: { id: true, tenantId: true, status: true },
  })
}

async function garantirPedidoLocal(
  tenantId: string,
  orderId: string,
  cliente: ClienteIfood,
  timezone: string,
) {
  const existente = await prismaDoTenant(tenantId).pedido.findFirst({
    where: { canal: "IFOOD", idExterno: orderId },
    select: { id: true, status: true, tipoEntrega: true },
  })
  if (existente) return existente
  const detalhe = await cliente.obterPedido(orderId)
  await criarPedidoDePlaced(tenantId, detalhe, timezone)
  return prismaDoTenant(tenantId).pedido.findFirstOrThrow({
    where: { canal: "IFOOD", idExterno: orderId },
    select: { id: true, status: true, tipoEntrega: true },
  })
}

export async function processarEventoIfood(
  registroId: string,
  evento: EventoIfoodNormalizado,
  cliente: ClienteIfood = criarClienteIfood(),
) {
  try {
    const conexao = await resolverConexao(evento.merchantId)
    if (!conexao || conexao.status !== "ATIVA") {
      await marcarEventoProcessado(registroId, "MERCHANT_SEM_CONEXAO")
      return { ok: false as const, motivo: "MERCHANT_SEM_CONEXAO" as const }
    }

    const tenantId = conexao.tenantId
    const timezone =
      (await prisma.tenant.findUnique({ where: { id: tenantId }, select: { timezone: true } }))?.timezone ??
      "America/Sao_Paulo"

    await prisma.conexaoCanalVenda.update({
      where: { id: conexao.id },
      data: { ultimoEventoEm: new Date() },
    })

    const tipo = evento.tipo
    const statusAlvo = statusDoEventoIfood(tipo)

    if (statusAlvo === undefined) {
      await marcarEventoProcessado(registroId)
      return { ok: true as const, ignorado: true as const }
    }

    if (tipo === "PLACED" || tipo === "PLC" || statusAlvo === "PENDENTE") {
      if (!evento.orderId) {
        await marcarEventoProcessado(registroId, "SEM_ORDER_ID")
        return { ok: false as const, motivo: "SEM_ORDER_ID" as const }
      }
      const jaExiste = await prismaDoTenant(tenantId).pedido.findFirst({
        where: { canal: "IFOOD", idExterno: evento.orderId },
        select: { id: true },
      })
      if (!jaExiste) {
        const detalhe = await cliente.obterPedido(evento.orderId)
        await criarPedidoDePlaced(tenantId, detalhe, timezone)
        await registrarAuditoria({
          tenantId,
          userId: null,
          entidade: "Pedido",
          entidadeId: evento.orderId,
          acao: "IFOOD_PLACED",
          depois: { orderId: evento.orderId },
        })
      }
      await marcarEventoProcessado(registroId)
      return { ok: true as const }
    }

    if (statusAlvo === null) {
      if (evento.orderId) {
        const pedido = await prismaDoTenant(tenantId).pedido.findFirst({
          where: { canal: "IFOOD", idExterno: evento.orderId },
          select: { id: true },
        })
        if (pedido) {
          await prismaDoTenant(tenantId).pedidoEvento.create({
            data: {
              tenantId,
              pedidoId: pedido.id,
              tipo: "NOTA",
              descricao: "Pedido de cancelamento no iFood foi recusado",
            },
          })
        }
      }
      await marcarEventoProcessado(registroId)
      return { ok: true as const }
    }

    if (!evento.orderId) {
      await marcarEventoProcessado(registroId, "SEM_ORDER_ID")
      return { ok: false as const, motivo: "SEM_ORDER_ID" as const }
    }

    const pedido = await garantirPedidoLocal(tenantId, evento.orderId, cliente, timezone)

    if (statusAlvo === "CANCELADO") {
      if (pedido.status !== "CANCELADO") {
        await cancelarPedido(tenantId, { userId: null, papel: "DONO" }, pedido.id, "Cancelado no iFood", {
          origemCanal: true,
        })
      }
      await marcarEventoProcessado(registroId)
      return { ok: true as const }
    }

    if (!deveAplicarStatusIfood(pedido.status, statusAlvo)) {
      await marcarEventoProcessado(registroId)
      return { ok: true as const, ignorado: true as const }
    }

    await prismaDoTenant(tenantId).$transaction(async (tx) => {
      await aplicarTransicaoDeStatus(
        tx,
        tenantId,
        { userId: null, papel: "DONO" },
        pedido.id,
        statusAlvo,
        { origemCanal: true, descricaoExtra: `Evento iFood ${tipo}` },
      )
    })

    await marcarEventoProcessado(registroId)
    return { ok: true as const }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "erro desconhecido"
    await marcarEventoProcessado(registroId, mensagem)
    throw erro
  }
}
