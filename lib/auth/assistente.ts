import { timingSafeEqual } from "node:crypto"

import { env } from "@/lib/config/env"
import type { CanalAssistente, Modulo, PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { LIMITES, limitar } from "@/lib/auth/rate-limit"
import { ipDaRequisicao } from "@/lib/http/rota"

export const HEADER_SEGREDO = "x-pratio-assistente-segredo"
export const HEADER_CANAL = "x-pratio-canal"
export const HEADER_USUARIO_CANAL = "x-pratio-usuario-canal"
export const HEADER_CHAT_ID = "x-pratio-chat-id"

const CANAIS: Record<string, CanalAssistente> = {
  telegram: "TELEGRAM",
  whatsapp: "WHATSAPP",
}

/** Contexto de leitura do assistente (Telegram, WhatsApp ou MCP). */
export type ContextoConsultaAssistente = {
  tenantId: string
  userId: string
  papel: PapelMembro
  canal: CanalAssistente
  nomeUsuario: string
  timezone: string
  /** Presente no Telegram/WhatsApp; ausente no MCP. */
  vinculoId?: string
  /** Presente no MCP; ausente nos canais de chat. */
  tokenId?: string
  usuarioCanal?: string
  chatId?: string
  /** Módulos ativos do tenant. No MCP vêm do token; ausente nos canais de chat. */
  modulos?: Modulo[]
}

/** Contexto de canal com vínculo (ações de escrita exigem estes campos). */
export type ContextoAssistente = ContextoConsultaAssistente & {
  usuarioCanal: string
  chatId: string
  vinculoId: string
}

function segredoValido(recebido: string | null, esperado: string | undefined): boolean {
  if (!recebido || !esperado) return false
  const a = Buffer.from(recebido)
  const b = Buffer.from(esperado)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function exigirSegredoDoAssistente(request: Request): void {
  const configurado = env().PRATIO_ASSISTENTE_SEGREDO || undefined
  if (!segredoValido(request.headers.get(HEADER_SEGREDO), configurado)) {
    throw new ErroDeNegocio(401, "SEGREDO_INVALIDO", "Segredo do assistente inválido.")
  }
}

export function lerIdentidadeDoCanal(request: Request): {
  canal: CanalAssistente
  usuarioCanal: string
  chatId: string
} {
  const canalBruto = (request.headers.get(HEADER_CANAL) ?? "").trim().toLowerCase()
  const canal = CANAIS[canalBruto]
  if (!canal) {
    throw new ErroDeNegocio(422, "VALIDACAO", "Informe um canal válido (ex.: telegram).")
  }
  const usuarioCanal = (request.headers.get(HEADER_USUARIO_CANAL) ?? "").trim()
  const chatId = (request.headers.get(HEADER_CHAT_ID) ?? "").trim()
  if (!usuarioCanal || !chatId) {
    throw new ErroDeNegocio(422, "VALIDACAO", "Informe o usuário e o chat do canal.")
  }
  return { canal, usuarioCanal, chatId }
}

export function aplicarRateLimitDoAssistente(request: Request, identidade?: { canal: string; usuarioCanal: string }): void {
  const ip = ipDaRequisicao(request)
  const porIp = limitar(`assistente-ip:${ip}`, LIMITES.assistentePorIp)
  if (!porIp.ok) {
    throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
      headers: { "Retry-After": String(porIp.retryAfterSegundos) },
    })
  }
  if (identidade) {
    const chave = `assistente:${identidade.canal}:${identidade.usuarioCanal}`
    const porUsuario = limitar(chave, LIMITES.assistente)
    if (!porUsuario.ok) {
      throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
        headers: { "Retry-After": String(porUsuario.retryAfterSegundos) },
      })
    }
  }
}

/** Resolve o vínculo ativo a partir dos headers do canal. Sem vínculo → 401 VINCULO_NAO_ENCONTRADO. */
export async function exigirContextoDoAssistente(request: Request, opcoes: { atualizarChat?: boolean } = {}): Promise<ContextoAssistente> {
  exigirSegredoDoAssistente(request)
  const identidade = lerIdentidadeDoCanal(request)
  aplicarRateLimitDoAssistente(request, identidade)

  const vinculo = await prisma.vinculoCanal.findUnique({
    where: { canal_usuarioCanal: { canal: identidade.canal, usuarioCanal: identidade.usuarioCanal } },
    select: {
      id: true,
      tenantId: true,
      userId: true,
      chatId: true,
      revogadoEm: true,
      tenant: { select: { timezone: true, status: true } },
    },
  })
  if (!vinculo || vinculo.revogadoEm || vinculo.tenant.status === "CANCELADO") {
    throw new ErroDeNegocio(401, "VINCULO_NAO_ENCONTRADO", mensagemVinculoAusente(identidade.canal))
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: vinculo.userId, tenantId: vinculo.tenantId, ativo: true },
    select: { papel: true, user: { select: { nome: true, ativo: true } } },
  })
  if (!membership || !membership.user.ativo) {
    throw new ErroDeNegocio(401, "VINCULO_NAO_ENCONTRADO", mensagemVinculoAusente(identidade.canal))
  }

  if (opcoes.atualizarChat !== false && vinculo.chatId !== identidade.chatId) {
    await prisma.vinculoCanal.update({
      where: { id: vinculo.id },
      data: { chatId: identidade.chatId },
    })
  }

  return {
    tenantId: vinculo.tenantId,
    userId: vinculo.userId,
    papel: membership.papel,
    canal: identidade.canal,
    usuarioCanal: identidade.usuarioCanal,
    chatId: identidade.chatId,
    vinculoId: vinculo.id,
    nomeUsuario: membership.user.nome,
    timezone: vinculo.tenant.timezone,
  }
}

export function mensagemVinculoAusente(canal: CanalAssistente): string {
  if (canal === "WHATSAPP") {
    return "Vínculo do canal não encontrado. Envie o código de 6 dígitos gerado em Configurações → Assistente."
  }
  return "Vínculo do canal não encontrado. Envie /start com o código gerado em Configurações → Assistente."
}

export function canalParaOrigem(canal: CanalAssistente): string {
  if (canal === "TELEGRAM") return "assistente_telegram"
  if (canal === "WHATSAPP") return "assistente_whatsapp"
  if (canal === "MCP") return "assistente_mcp"
  return "assistente_n8n"
}

export function parseCanalQuery(valor: string | null): CanalAssistente {
  const canal = CANAIS[(valor ?? "").trim().toLowerCase()]
  if (!canal) throw new ErroDeNegocio(422, "VALIDACAO", "Informe um canal válido (ex.: telegram).")
  return canal
}
