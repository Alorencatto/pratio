import type { EventoNotificacao } from "@/lib/generated/prisma/enums"
import { naoEncontrado } from "@/lib/http/erros"
import { MODELOS_MENSAGEM_PADRAO } from "@/lib/config/modelos-mensagem"
import { linkWhatsApp, renderizarMensagem } from "@/lib/domain/mensagem"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function montarMensagem(tenantId: string, pedidoId: string, evento: EventoNotificacao) {
  const db = prismaDoTenant(tenantId)
  const pedido = await db.pedido.findFirst({ where: { id: pedidoId }, include: { cliente: { select: { nome: true, telefone: true } }, tenant: { select: { nome: true } } } })
  if (!pedido) throw naoEncontrado("Pedido")
  const modelo = await db.modeloMensagem.findFirst({ where: { evento, canal: "WHATSAPP", ativo: true }, select: { texto: true } })
  const texto = renderizarMensagem(modelo?.texto ?? MODELOS_MENSAGEM_PADRAO[evento], { cliente: pedido.cliente.nome, numero: pedido.numero, negocio: pedido.tenant.nome, total: pedido.totalCentavos })
  return { texto, href: linkWhatsApp(pedido.cliente.telefone, texto), destino: pedido.cliente.telefone }
}

export async function registrarEnvioDeMensagem(tenantId: string, userId: string, pedidoId: string, evento: EventoNotificacao) {
  const mensagem = await montarMensagem(tenantId, pedidoId, evento)
  const db = prismaDoTenant(tenantId), now = new Date()
  await db.$transaction(async (tx) => {
    await tx.notificacaoLog.create({ data: { tenantId, pedidoId, evento, canal: "WHATSAPP", destino: mensagem.destino, status: "ENVIADA", enviadaEm: now } })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId, tipo: "NOTIFICACAO", descricao: `Mensagem ${evento} preparada para WhatsApp`, userId } })
  })
  return { ok: true }
}
