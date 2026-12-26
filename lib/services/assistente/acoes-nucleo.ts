import type { z } from "zod"

import type { ContextoAssistente } from "@/lib/auth/assistente"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, semPermissao } from "@/lib/http/erros"
import type { esquemaPrepararAcao } from "@/lib/schemas/assistente"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import { erroDeTransacaoExpirada } from "./erros-prisma"

export type EntradaAcao = z.output<typeof esquemaPrepararAcao>
export type AtorAcao = { userId: string; papel: PapelMembro }

/** Mesmos papéis de `POST /api/v1/pedidos/[id]/status`. */
export const PAPEIS_DE_STATUS: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"]
/** Mesmos papéis de `POST /api/v1/pedidos/[id]/pagamentos`. */
export const PAPEIS_DE_PAGAMENTO: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]
/** Mesmos papéis de `POST /api/v1/pedidos` (criar). */
export const PAPEIS_DE_CRIAR_PEDIDO: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]
/** Mesmos papéis de `POST /api/v1/pedidos/[id]/cancelar`. */
export const PAPEIS_DE_CANCELAR_PEDIDO: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]
/** Compra por foto/texto no assistente: quem vê custo (Dono/Gerente). */
export const PAPEIS_DE_COMPRA: readonly PapelMembro[] = ["DONO", "GERENTE"]
/** Desfazer pagamento (ADR 0072): só Dono/Gerente, mesmo se Atendente confirmou. */
export const PAPEIS_DE_DESFAZER_PAGAMENTO: readonly PapelMembro[] = ["DONO", "GERENTE"]
export const CINCO_MINUTOS = 300_000

export type OrigemResolucao = "ASSISTENTE" | "PAINEL"

export function identidadeDaAcao(ctx: ContextoAssistente) {
  return { tenantId: ctx.tenantId, vinculoId: ctx.vinculoId, userId: ctx.userId, chatId: ctx.chatId }
}

export function veTodasAsAcoesDoAssistente(papel: PapelMembro) {
  return papel === "DONO" || papel === "GERENTE"
}

/** Telegram: from.id numérico e igual ao chat privado. WhatsApp: BSUID e wa_id podem diferir. MCP: chatId = mcp:tokenId. */
export function identidadeDoCanalValida(
  canal: ContextoAssistente["canal"],
  usuarioCanal: string,
  chatId: string,
): boolean {
  if (canal === "TELEGRAM") {
    return /^\d+$/.test(usuarioCanal) && usuarioCanal === chatId
  }
  if (canal === "WHATSAPP") {
    return identidadeWhatsAppValida(usuarioCanal) && identidadeWhatsAppValida(chatId)
  }
  if (canal === "MCP") {
    return usuarioCanal.length > 0 && usuarioCanal.length <= 64 && chatId === `mcp:${usuarioCanal}`
  }
  return false
}

function identidadeWhatsAppValida(valor: string): boolean {
  return valor.length > 0 && valor.length <= 128 && !/[\s\u0000-\u001f\u007f]/.test(valor)
}

export async function validarAcessoDaAcao(tx: TransacaoDoTenant, ctx: ContextoAssistente) {
  if (!identidadeDoCanalValida(ctx.canal, ctx.usuarioCanal, ctx.chatId)) {
    throw semPermissao()
  }

  if (ctx.canal === "MCP") {
    const agora = new Date()
    const [token, membro] = await Promise.all([
      tx.tokenAssistente.findFirst({
        where: {
          id: ctx.vinculoId,
          userId: ctx.userId,
          revogadoEm: null,
          OR: [{ expiraEm: null }, { expiraEm: { gt: agora } }],
        },
        select: { id: true },
      }),
      tx.membership.findFirst({
        where: { userId: ctx.userId, ativo: true, user: { ativo: true } },
        select: { papel: true },
      }),
    ])
    if (!token || !membro || ctx.vinculoId !== ctx.usuarioCanal) throw semPermissao()
    return { userId: ctx.userId, papel: membro.papel }
  }

  const [vinculo, membro] = await Promise.all([
    tx.vinculoCanal.findFirst({
      where: { id: ctx.vinculoId, userId: ctx.userId, canal: ctx.canal, usuarioCanal: ctx.usuarioCanal, revogadoEm: null },
      select: { id: true },
    }),
    tx.membership.findFirst({
      where: { userId: ctx.userId, ativo: true, user: { ativo: true } },
      select: { papel: true },
    }),
  ])
  if (!vinculo || !membro) throw semPermissao()
  return { userId: ctx.userId, papel: membro.papel }
}

export function exigirPapelDaAcao(tipo: string, papel: PapelMembro) {
  if (tipo === "LISTA_MARCAR_COMPRADO" || tipo === "LISTA_GERAR") {
    if (!podeAcessarProducao(papel)) throw semPermissao()
    return
  }
  if (tipo === "PEDIDO_MUDAR_STATUS") {
    if (!PAPEIS_DE_STATUS.includes(papel)) throw semPermissao()
    return
  }
  if (tipo === "PEDIDO_REGISTRAR_PAGAMENTO") {
    if (!PAPEIS_DE_PAGAMENTO.includes(papel)) throw semPermissao()
    return
  }
  if (tipo === "PEDIDO_CRIAR") {
    if (!PAPEIS_DE_CRIAR_PEDIDO.includes(papel)) throw semPermissao()
    return
  }
  if (tipo === "PEDIDO_CANCELAR") {
    if (!PAPEIS_DE_CANCELAR_PEDIDO.includes(papel)) throw semPermissao()
    return
  }
  if (tipo === "COMPRA_REGISTRAR") {
    if (!PAPEIS_DE_COMPRA.includes(papel)) throw semPermissao()
    return
  }
  throw conflito("ACAO_DESCONHECIDA", "Esta ação não é reconhecida.")
}

/** Papéis para desfazer: pagamento é mais restrito que confirmar (ADR 0072). Criar pedido não desfaz. */
export function exigirPapelParaDesfazer(tipo: string, papel: PapelMembro) {
  if (tipo === "PEDIDO_CRIAR") {
    throw conflito("ACAO_SEM_DESFAZER", "Criação de pedido não pode ser desfeita pelo assistente. Cancele o pedido no painel.")
  }
  if (tipo === "PEDIDO_CANCELAR") {
    throw conflito("ACAO_SEM_DESFAZER", "Cancelamento de pedido não pode ser desfeito pelo assistente.")
  }
  if (tipo === "LISTA_GERAR") {
    throw conflito("ACAO_SEM_DESFAZER", "Geração de lista de compras não pode ser desfeita pelo assistente.")
  }
  if (tipo === "PEDIDO_REGISTRAR_PAGAMENTO") {
    if (!PAPEIS_DE_DESFAZER_PAGAMENTO.includes(papel)) throw semPermissao()
    return
  }
  exigirPapelDaAcao(tipo, papel)
}

export function podeDesfazerAcaoDoAssistente(
  acao: { tipo: string; status: string; executadaEm: Date | null },
  papel: PapelMembro,
  agora = new Date(),
) {
  if (acao.tipo === "PEDIDO_CRIAR" || acao.tipo === "PEDIDO_CANCELAR" || acao.tipo === "LISTA_GERAR") return false
  if (acao.status !== "EXECUTADA" || !acao.executadaEm) return false
  if (agora.getTime() - acao.executadaEm.getTime() >= CINCO_MINUTOS) return false
  try {
    exigirPapelParaDesfazer(acao.tipo, papel)
    return true
  } catch {
    return false
  }
}

export function marcaViaCanal(canal: string | null | undefined, nome: string) {
  const rotulo =
    canal === "WHATSAPP" ? "WhatsApp"
      : canal === "TELEGRAM" ? "Telegram"
        : canal === "MCP" ? "MCP"
          : null
  if (!rotulo) return undefined
  return `via ${rotulo} (${nome})`
}

export function mesmaIntencaoDaAcao(anterior: { tipo: string; parametros: unknown }, entrada: EntradaAcao) {
  if (anterior.tipo !== entrada.tipo) return false
  if (entrada.tipo === "PEDIDO_MUDAR_STATUS") {
    const parametros = anterior.parametros as { numero?: number; status?: string }
    return parametros.numero === entrada.parametros.numero && parametros.status === entrada.parametros.status
  }
  if (entrada.tipo === "PEDIDO_REGISTRAR_PAGAMENTO") {
    const parametros = anterior.parametros as { numero?: number; metodo?: string; valorCentavos?: number }
    return parametros.numero === entrada.parametros.numero
      && parametros.metodo === entrada.parametros.metodo
      && parametros.valorCentavos === entrada.parametros.valorCentavos
  }
  if (entrada.tipo === "COMPRA_REGISTRAR") {
    const parametros = anterior.parametros as {
      rascunhoId?: string
      fornecedorId?: string | null
      data?: string
      itens?: { chave: string; insumoId?: string }[]
    }
    return parametros.rascunhoId === entrada.parametros.rascunhoId
      && (parametros.fornecedorId ?? null) === (entrada.parametros.fornecedorId ?? null)
      && (parametros.data ?? null) === (entrada.parametros.data ?? null)
      && JSON.stringify(parametros.itens ?? []) === JSON.stringify(entrada.parametros.itens ?? [])
  }
  if (entrada.tipo === "PEDIDO_CANCELAR") {
    const parametros = anterior.parametros as { numero?: number; motivo?: string }
    return parametros.numero === entrada.parametros.numero && parametros.motivo === entrada.parametros.motivo
  }
  if (entrada.tipo === "LISTA_GERAR") {
    const parametros = anterior.parametros as {
      de?: string
      ate?: string
      dias?: number
      incluirPendentes?: boolean
      novaVersao?: boolean
    }
    return (parametros.de ?? null) === (entrada.parametros.de ?? null)
      && (parametros.ate ?? null) === (entrada.parametros.ate ?? null)
      && (parametros.dias ?? null) === (entrada.parametros.dias ?? null)
      && (parametros.incluirPendentes ?? false) === (entrada.parametros.incluirPendentes ?? false)
      && (parametros.novaVersao ?? false) === (entrada.parametros.novaVersao ?? false)
  }
  if (entrada.tipo === "PEDIDO_CRIAR") {
    // Comparação estrutural: JSON do Postgres pode reordenar chaves (#207 / RF-1307).
    const parametros = anterior.parametros as {
      clienteId?: string
      itens?: { produtoId: string; quantidade: number; observacao?: string }[]
      tipoEntrega?: string
      dataEntrega?: string
      taxaEntregaCentavos?: number
      enderecoEntrega?: unknown
      janelaInicio?: string
      janelaFim?: string
      desconto?: unknown
      descontoMotivo?: string
      observacoes?: string
      confirmarAoCriar?: boolean
    }
    const itensAnteriores = (parametros.itens ?? []).map((item) => [
      item.produtoId,
      item.quantidade,
      item.observacao ?? null,
    ])
    const itensEntrada = entrada.parametros.itens.map((item) => [
      item.produtoId,
      item.quantidade,
      item.observacao ?? null,
    ])
    return parametros.clienteId === entrada.parametros.clienteId
      && parametros.tipoEntrega === entrada.parametros.tipoEntrega
      && parametros.dataEntrega === entrada.parametros.dataEntrega
      && (parametros.taxaEntregaCentavos ?? 0) === entrada.parametros.taxaEntregaCentavos
      && (parametros.confirmarAoCriar ?? false) === (entrada.parametros.confirmarAoCriar ?? false)
      && (parametros.janelaInicio ?? null) === (entrada.parametros.janelaInicio ?? null)
      && (parametros.janelaFim ?? null) === (entrada.parametros.janelaFim ?? null)
      && (parametros.descontoMotivo ?? null) === (entrada.parametros.descontoMotivo ?? null)
      && (parametros.observacoes ?? null) === (entrada.parametros.observacoes ?? null)
      && JSON.stringify(parametros.desconto ?? null) === JSON.stringify(entrada.parametros.desconto ?? null)
      && JSON.stringify(parametros.enderecoEntrega ?? null) === JSON.stringify(entrada.parametros.enderecoEntrega ?? null)
      && JSON.stringify(itensAnteriores) === JSON.stringify(itensEntrada)
  }
  const parametros = anterior.parametros as { listaId?: string; itens?: { insumo: string; comprado: boolean }[] }
  return parametros.listaId === entrada.parametros.listaId
    && JSON.stringify((parametros.itens ?? []).map((item) => [item.insumo, item.comprado]))
    === JSON.stringify(entrada.parametros.itens.map((item) => [item.insumo, item.comprado]))
}

export async function transacaoDaAcao<T>(ctx: ContextoAssistente, executar: (tx: TransacaoDoTenant) => Promise<T>): Promise<T> {
  const db = prismaDoTenant(ctx.tenantId)
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(executar, { isolationLevel: "Serializable" })
    } catch (erro) {
      const expirada = erroDeTransacaoExpirada(erro)
      if (expirada) throw expirada
      if (!erro || typeof erro !== "object" || !("code" in erro) || !["P2002", "P2034"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("ACAO_CONCORRENTE", "A ação mudou. Tente novamente.")
}

export async function gravarAcao(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: EntradaAcao,
  chavePreparo: string,
  agora: Date,
  previa: Prisma.InputJsonValue,
) {
  const acao = await tx.acaoAssistente.create({ data: {
    ...identidadeDaAcao(ctx), chavePreparo, tipo: entrada.tipo, parametros: entrada.parametros, previa,
    expiraEm: new Date(agora.getTime() + CINCO_MINUTOS),
  } })
  return { acaoId: acao.id, previa, expiraEm: acao.expiraEm, status: acao.status }
}
