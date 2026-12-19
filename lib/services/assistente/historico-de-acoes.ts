import type { z } from "zod"

import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { naoEncontrado } from "@/lib/http/erros"
import type { esquemaQueryAcoesAssistentePainel } from "@/lib/schemas/assistente"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  CINCO_MINUTOS,
  podeDesfazerAcaoDoAssistente,
  veTodasAsAcoesDoAssistente,
} from "./acoes-nucleo"
import { desfazerAcaoPeloPainel } from "./acoes"

export const ROTULO_TIPO_ACAO_ASSISTENTE: Record<string, string> = {
  LISTA_MARCAR_COMPRADO: "Lista de compras",
  PEDIDO_MUDAR_STATUS: "Status do pedido",
  PEDIDO_REGISTRAR_PAGAMENTO: "Pagamento",
  COMPRA_REGISTRAR: "Compra",
  PEDIDO_CRIAR: "Criação de pedido",
  PEDIDO_CANCELAR: "Cancelamento de pedido",
}

export const ROTULO_STATUS_ACAO_ASSISTENTE: Record<string, string> = {
  PENDENTE: "Pendente",
  EXECUTADA: "Confirmada",
  CANCELADA: "Cancelada",
  DESFEITA: "Desfeita",
  FALHOU: "Falhou",
  EXPIRADA: "Expirada",
}

type Filtros = z.output<typeof esquemaQueryAcoesAssistentePainel>
type AtorPainel = { userId: string; papel: PapelMembro; nome: string }

function textoDeJson(valor: unknown): string | null {
  if (!valor || typeof valor !== "object") return null
  const texto = (valor as { texto?: unknown }).texto
  return typeof texto === "string" ? texto : null
}

function linkDaAcao(tipo: string, previa: unknown, resultado: unknown): { href: string; rotulo: string } | null {
  const base = (previa && typeof previa === "object" ? previa : {}) as Record<string, unknown>
  const fim = (resultado && typeof resultado === "object" ? resultado : {}) as Record<string, unknown>
  if (tipo === "PEDIDO_MUDAR_STATUS" || tipo === "PEDIDO_REGISTRAR_PAGAMENTO") {
    const pedidoId = typeof base.pedidoId === "string" ? base.pedidoId : typeof fim.pedidoId === "string" ? fim.pedidoId : null
    const numero = typeof base.numero === "number" ? base.numero : typeof fim.numero === "number" ? fim.numero : null
    if (!pedidoId) return null
    return { href: `/pedidos/${pedidoId}`, rotulo: numero ? `Pedido #${numero}` : "Pedido" }
  }
  if (tipo === "LISTA_MARCAR_COMPRADO") {
    const listaId = typeof base.listaId === "string" ? base.listaId : typeof fim.listaId === "string" ? fim.listaId : null
    if (!listaId) return null
    return { href: `/listas-compras/${listaId}`, rotulo: "Lista de compras" }
  }
  if (tipo === "COMPRA_REGISTRAR") {
    const compraId = typeof fim.compraId === "string" ? fim.compraId : typeof base.compraId === "string" ? base.compraId : null
    const linkPainel = typeof fim.linkPainel === "string" ? fim.linkPainel : typeof base.linkPainel === "string" ? base.linkPainel : null
    if (compraId) return { href: `/estoque?vista=compras&compra=${compraId}`, rotulo: "Compra" }
    if (linkPainel) return { href: linkPainel, rotulo: "Rascunho no painel" }
  }
  return null
}

function rotuloSituacao(acao: {
  status: string
  resultado: unknown
  expiraEm: Date
}, agora: Date) {
  if (acao.status === "PENDENTE" && acao.expiraEm <= agora) return "Expirada"
  if (acao.status === "DESFEITA") {
    const via = acao.resultado && typeof acao.resultado === "object"
      ? (acao.resultado as { desfeitaVia?: string }).desfeitaVia
      : undefined
    return via === "painel" ? "Desfeita (painel)" : "Desfeita"
  }
  return ROTULO_STATUS_ACAO_ASSISTENTE[acao.status] ?? acao.status
}

export async function listarAcoesDoAssistente(
  tenantId: string,
  ator: AtorPainel,
  filtros: Filtros,
) {
  const db = prismaDoTenant(tenantId)
  const agora = new Date()
  const veTodas = veTodasAsAcoesDoAssistente(ator.papel)
  const where = {
    ...(veTodas ? (filtros.userId ? { userId: filtros.userId } : {}) : { userId: ator.userId }),
    ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
    ...(filtros.status === "EXPIRADA"
      ? { status: "PENDENTE", expiraEm: { lte: agora } }
      : filtros.status
        ? { status: filtros.status }
        : {}),
    ...(filtros.de || filtros.ate
      ? {
        createdAt: {
          ...(filtros.de ? { gte: new Date(`${filtros.de}T00:00:00.000Z`) } : {}),
          ...(filtros.ate ? { lte: new Date(`${filtros.ate}T23:59:59.999Z`) } : {}),
        },
      }
      : {}),
  }

  const cursor = filtros.cursor
    ? await db.acaoAssistente.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } })
    : null
  if (filtros.cursor && !cursor) throw naoEncontrado("Cursor")

  const limite = filtros.limite ?? LIMITE_PADRAO_LISTA
  const linhas = await db.acaoAssistente.findMany({
    where,
    ...(cursor ? { cursor, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limite + 1,
  })
  const pagina = linhas.slice(0, limite)
  const userIds = [...new Set(pagina.map((linha) => linha.userId))]
  const [membrosPagina, membrosFiltro] = await Promise.all([
    db.membership.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, user: { select: { nome: true } } },
    }),
    veTodas
      ? db.membership.findMany({
          where: { ativo: true, user: { ativo: true } },
          orderBy: { user: { nome: "asc" } },
          select: { userId: true, user: { select: { nome: true } } },
          take: 100,
        })
      : Promise.resolve([]),
  ])
  const nomes = new Map(membrosPagina.map((m) => [m.userId, m.user.nome]))

  return {
    membros: membrosFiltro.map((m) => ({ id: m.userId, nome: m.user.nome })),
    itens: pagina.map((acao) => {
      const podeDesfazer = podeDesfazerAcaoDoAssistente(acao, ator.papel, agora)
      const desfazerAte = acao.executadaEm
        ? new Date(acao.executadaEm.getTime() + CINCO_MINUTOS).toISOString()
        : null
      return {
        id: acao.id,
        tipo: acao.tipo,
        tipoRotulo: ROTULO_TIPO_ACAO_ASSISTENTE[acao.tipo] ?? acao.tipo,
        status: acao.status === "PENDENTE" && acao.expiraEm <= agora ? "EXPIRADA" : acao.status,
        statusRotulo: rotuloSituacao(acao, agora),
        canal: "TELEGRAM" as const,
        canalRotulo: "Telegram",
        createdAt: acao.createdAt.toISOString(),
        executadaEm: acao.executadaEm?.toISOString() ?? null,
        expiraEm: acao.expiraEm.toISOString(),
        usuario: { id: acao.userId, nome: nomes.get(acao.userId) ?? "Membro" },
        previaTexto: textoDeJson(acao.previa),
        resultadoTexto: textoDeJson(acao.resultado),
        link: linkDaAcao(acao.tipo, acao.previa, acao.resultado),
        podeDesfazer,
        desfazerAte: podeDesfazer ? desfazerAte : null,
      }
    }),
    proximoCursor: linhas.length > limite ? pagina.at(-1)?.id ?? null : null,
  }
}

export async function desfazerAcaoDoAssistenteNoPainel(
  tenantId: string,
  ator: AtorPainel,
  acaoId: string,
) {
  return desfazerAcaoPeloPainel(tenantId, ator, acaoId)
}
