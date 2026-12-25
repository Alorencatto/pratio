import { AsyncLocalStorage } from "node:async_hooks"
import { randomBytes } from "node:crypto"
import * as Sentry from "@sentry/nextjs"

import type { ContextoAssistente, ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { hashToken } from "@/lib/auth/tokens"
import { env } from "@/lib/config/env"
import { podeGerenciarTokensMcp } from "@/lib/domain/permissoes"
import type { Modulo } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio } from "@/lib/http/erros"
import { verificarRateLimitOuLancar } from "@/lib/http/rate-limit-postgres-helper"
import { ipDaRequisicao } from "@/lib/http/rota"
import { prisma } from "@/lib/prisma"
import { registrarAuditoria } from "@/lib/services/auditoria"

export const PREFIXO_TOKEN_MCP = "prt_mcp_"
export const ESCOPO_LEITURA_MCP = "leitura"
export const ESCOPO_ESCRITA_MCP = "escrita"

export function chatIdMcp(tokenId: string): string {
  return `mcp:${tokenId}`
}

const LIMITE_POR_IP = { limite: 120, janelaSegundos: 60 }
const LIMITE_POR_TOKEN = { limite: 60, janelaSegundos: 60 }

export type ContextoMcp = {
  tokenId: string
  tenantId: string
  userId: string
  papel: ContextoConsultaAssistente["papel"]
  nomeUsuario: string
  timezone: string
  origemCliente: string
  escopos: string[]
  modulos: Modulo[]
  omitirEscritaNaListagem?: boolean
}

const armazenamento = new AsyncLocalStorage<ContextoMcp>()

export function tentarContextoMcp(): ContextoMcp | undefined {
  return armazenamento.getStore()
}

export function contextoMcpAtual(): ContextoMcp {
  const ctx = tentarContextoMcp()
  if (!ctx) {
    throw new ErroDeNegocio(500, "CONTEXTO_MCP_AUSENTE", "Contexto MCP indisponível nesta chamada.")
  }
  return ctx
}

export function comoContextoConsulta(ctx: ContextoMcp): ContextoConsultaAssistente {
  return {
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    papel: ctx.papel,
    canal: "MCP",
    nomeUsuario: ctx.nomeUsuario,
    timezone: ctx.timezone,
    tokenId: ctx.tokenId,
    modulos: ctx.modulos,
  }
}

/**
 * Contexto sintético para escrita M2: sem VinculoCanal.
 * `vinculoId` = tokenId; `chatId` = `mcp:${tokenId}`; `usuarioCanal` = tokenId.
 */
export function comoContextoAssistenteMcp(ctx: ContextoMcp): ContextoAssistente {
  return {
    ...comoContextoConsulta(ctx),
    usuarioCanal: ctx.tokenId,
    chatId: chatIdMcp(ctx.tokenId),
    vinculoId: ctx.tokenId,
  }
}

export function exigirEscopoEscrita(ctx: ContextoMcp): void {
  if (!ctx.escopos.includes(ESCOPO_ESCRITA_MCP)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Este token MCP não tem permissão de escrita.")
  }
}

export async function comContextoMcp<T>(ctx: ContextoMcp, executar: () => Promise<T>): Promise<T> {
  return armazenamento.run(ctx, executar)
}

export function gerarTokenMcpEmClaro(): { token: string; tokenHash: string; prefixo: string } {
  const token = `${PREFIXO_TOKEN_MCP}${randomBytes(32).toString("base64url")}`
  return {
    token,
    tokenHash: hashToken(token),
    prefixo: token.slice(0, 12),
  }
}

export function truncarOrigemCliente(valor: string): string {
  return valor.trim().slice(0, 200) || "desconhecida"
}

export function origemClienteDaRequisicao(request: Request, clientInfo?: { name?: string; version?: string } | null): string {
  if (clientInfo?.name) {
    const versao = clientInfo.version ? `/${clientInfo.version}` : ""
    return truncarOrigemCliente(`${clientInfo.name}${versao}`)
  }
  const userAgent = request.headers.get("user-agent")
  if (userAgent) return truncarOrigemCliente(userAgent)
  return "desconhecida"
}

/** Lê `params.clientInfo` de um `initialize` JSON-RPC sem consumir o body da requisição original. */
export async function lerClientInfoDoCorpo(
  request: Request,
): Promise<{ name?: string; version?: string } | null> {
  if (request.method !== "POST") return null
  try {
    const corpo = (await request.clone().json()) as {
      method?: string
      params?: { clientInfo?: { name?: string; version?: string } }
    }
    if (corpo?.method === "initialize" && corpo.params?.clientInfo?.name) {
      return corpo.params.clientInfo
    }
  } catch {
    // Corpo vazio, não-JSON ou SSE — cai no User-Agent.
  }
  return null
}

/**
 * Proteção DNS rebinding da spec MCP — só em localhost.
 * Em produção (HTTPS público), clientes como Codex/Claude mandam o próprio Origin;
 * a segurança fica no Bearer. Exigir Origin === APP_URL quebrava o MCP remoto (403).
 */
export function validarOrigemMcp(request: Request): void {
  const origem = request.headers.get("origin")
  if (!origem) return
  const host = new URL(request.url).hostname
  const local = host === "localhost" || host === "127.0.0.1" || host === "::1"
  if (!local) return

  const porta = new URL(request.url).port
  const origensOk = new Set([
    new URL(env().APP_URL).origin,
    `http://${host}${porta ? `:${porta}` : ""}`,
    `http://127.0.0.1${porta ? `:${porta}` : ""}`,
  ])
  if (!origensOk.has(origem)) {
    throw new ErroDeNegocio(403, "ORIGEM_INVALIDA", "Requisição de origem não permitida.")
  }
}

function respostaNaoAutorizado(): never {
  throw new ErroDeNegocio(401, "NAO_AUTENTICADO", "Token MCP inválido ou ausente.", {
    headers: { "WWW-Authenticate": "Bearer" },
  })
}

function registrarFalhaSemTenant(request: Request, motivo: string): void {
  const ip = ipDaRequisicao(request)
  const userAgent = request.headers.get("user-agent") ?? "desconhecida"
  console.warn(JSON.stringify({ evento: "mcp_auth_falhou", motivo, ip, userAgent }))
  Sentry.captureMessage(`MCP auth falhou: ${motivo}`, {
    level: "warning",
    extra: { ip, userAgent, motivo },
  })
}

/**
 * Resolve Bearer → TokenAssistente + Membership.
 * Token desconhecido: 401 sem AuditLog.
 * Revogado/expirado: 401 + AuditLog nao_autorizado no tenant.
 * Papel sem permissão MCP: 403.
 */
export async function autenticarRequisicaoMcp(request: Request): Promise<ContextoMcp> {
  const autorizacao = request.headers.get("authorization") ?? ""
  const match = /^Bearer\s+(.+)$/i.exec(autorizacao.trim())
  if (!match?.[1]) {
    registrarFalhaSemTenant(request, "ausente")
    respostaNaoAutorizado()
  }

  const tokenHash = hashToken(match[1].trim())
  const registro = await prisma.tokenAssistente.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      tenantId: true,
      userId: true,
      escopos: true,
      revogadoEm: true,
      expiraEm: true,
      tenant: {
        select: {
          timezone: true,
          status: true,
          modulos: { where: { ativo: true }, select: { modulo: true } },
        },
      },
    },
  })

  if (!registro) {
    registrarFalhaSemTenant(request, "desconhecido")
    respostaNaoAutorizado()
  }

  const clientInfo = await lerClientInfoDoCorpo(request)
  const origemCliente = origemClienteDaRequisicao(request, clientInfo)
  const agora = new Date()
  const invalido =
    Boolean(registro.revogadoEm) ||
    (registro.expiraEm !== null && registro.expiraEm <= agora) ||
    registro.tenant.status === "CANCELADO"

  if (invalido) {
    await registrarAuditoria({
      tenantId: registro.tenantId,
      userId: registro.userId,
      entidade: "AssistenteMcp",
      entidadeId: registro.id,
      acao: "CONSULTAR",
      depois: {
        tokenId: registro.id,
        canal: "MCP",
        origem: "assistente_mcp",
        origemCliente,
        tool: "auth",
        duracaoMs: 0,
        status: "nao_autorizado",
      },
    })
    respostaNaoAutorizado()
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: registro.userId, tenantId: registro.tenantId, ativo: true },
    select: { papel: true, user: { select: { nome: true, ativo: true } } },
  })
  if (!membership || !membership.user.ativo) {
    await registrarAuditoria({
      tenantId: registro.tenantId,
      userId: registro.userId,
      entidade: "AssistenteMcp",
      entidadeId: registro.id,
      acao: "CONSULTAR",
      depois: {
        tokenId: registro.id,
        canal: "MCP",
        origem: "assistente_mcp",
        origemCliente,
        tool: "auth",
        duracaoMs: 0,
        status: "nao_autorizado",
      },
    })
    respostaNaoAutorizado()
  }

  if (!podeGerenciarTokensMcp(membership.papel)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Seu papel não permite usar o MCP.")
  }

  return {
    tokenId: registro.id,
    tenantId: registro.tenantId,
    userId: registro.userId,
    papel: membership.papel,
    nomeUsuario: membership.user.nome,
    timezone: registro.tenant.timezone,
    origemCliente,
    escopos: registro.escopos,
    modulos: registro.tenant.modulos.map((item) => item.modulo),
  }
}

export async function aplicarRateLimitMcp(request: Request, tokenId?: string): Promise<void> {
  const ip = ipDaRequisicao(request)
  await verificarRateLimitOuLancar({ chave: `mcp-ip:${ip}`, ...LIMITE_POR_IP })
  if (tokenId) {
    await verificarRateLimitOuLancar({ chave: `mcp-token:${tokenId}`, ...LIMITE_POR_TOKEN })
  }
}

const INTERVALO_USO_TOKEN_MS = 60_000

export async function marcarUsoDoTokenMcp(tokenId: string, tenantId: string, origemCliente: string): Promise<void> {
  const agora = new Date()
  const limite = new Date(agora.getTime() - INTERVALO_USO_TOKEN_MS)
  await prisma.tokenAssistente.updateMany({
    where: {
      id: tokenId,
      tenantId,
      OR: [
        { ultimoUsoEm: null },
        { ultimoUsoEm: { lt: limite } },
        { ultimaOrigemCliente: { not: origemCliente } },
      ],
    },
    data: { ultimoUsoEm: agora, ultimaOrigemCliente: origemCliente },
  })
}

export async function auditarChamadaMcp(entrada: {
  ctx: ContextoMcp
  tool: string
  duracaoMs: number
  status: "sucesso" | "erro" | "nao_autorizado"
  codigo?: string
}): Promise<void> {
  await registrarAuditoria({
    tenantId: entrada.ctx.tenantId,
    userId: entrada.ctx.userId,
    entidade: "AssistenteMcp",
    entidadeId: entrada.ctx.tokenId,
    acao: "CONSULTAR",
    depois: {
      tokenId: entrada.ctx.tokenId,
      canal: "MCP",
      origem: "assistente_mcp",
      origemCliente: entrada.ctx.origemCliente,
      tool: entrada.tool,
      duracaoMs: entrada.duracaoMs,
      status: entrada.status,
      ...(entrada.codigo ? { codigo: entrada.codigo } : {}),
    },
  })
}
