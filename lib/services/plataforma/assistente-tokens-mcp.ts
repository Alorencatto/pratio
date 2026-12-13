import { gerarTokenMcpEmClaro } from "@/lib/auth/mcp"
import { podeGerenciarTokensMcp } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type TokenMcpListado = {
  id: string
  nome: string
  prefixo: string
  escopos: string[]
  criadoEm: string
  ultimoUsoEm: string | null
  ultimaOrigemCliente: string | null
  revogadoEm: string | null
  expiraEm: string | null
  usuario: { id: string; nome: string; email: string }
}

function exigirPermissao(papel: PapelMembro) {
  if (!podeGerenciarTokensMcp(papel)) throw semPermissao()
}

/** DONO vê todos; GERENTE só os próprios. */
export async function listarTokensMcp(tenantId: string, userId: string, papel: PapelMembro) {
  exigirPermissao(papel)
  const filtroUsuario = papel === "DONO" ? {} : { userId }
  const itens = await prismaDoTenant(tenantId).tokenAssistente.findMany({
    where: { ...filtroUsuario },
    orderBy: [{ revogadoEm: "asc" }, { criadoEm: "desc" }],
    select: {
      id: true,
      nome: true,
      prefixo: true,
      escopos: true,
      criadoEm: true,
      ultimoUsoEm: true,
      ultimaOrigemCliente: true,
      revogadoEm: true,
      expiraEm: true,
      user: { select: { id: true, nome: true, email: true } },
    },
  })
  return {
    itens: itens.map(
      (item): TokenMcpListado => ({
        id: item.id,
        nome: item.nome,
        prefixo: item.prefixo,
        escopos: item.escopos,
        criadoEm: item.criadoEm.toISOString(),
        ultimoUsoEm: item.ultimoUsoEm?.toISOString() ?? null,
        ultimaOrigemCliente: item.ultimaOrigemCliente,
        revogadoEm: item.revogadoEm?.toISOString() ?? null,
        expiraEm: item.expiraEm?.toISOString() ?? null,
        usuario: item.user,
      }),
    ),
  }
}

export async function criarTokenMcp(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  nome: string,
) {
  exigirPermissao(papel)
  const nomeLimpo = nome.trim()
  if (nomeLimpo.length < 2 || nomeLimpo.length > 80) {
    throw new ErroDeNegocio(422, "VALIDACAO", "Informe um nome entre 2 e 80 caracteres.")
  }

  const gerado = gerarTokenMcpEmClaro()
  const registro = await prismaDoTenant(tenantId).tokenAssistente.create({
    data: {
      tenantId,
      userId,
      nome: nomeLimpo,
      tokenHash: gerado.tokenHash,
      prefixo: gerado.prefixo,
      escopos: ["leitura", "escrita"],
    },
    select: { id: true, nome: true, prefixo: true, criadoEm: true },
  })

  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "TokenAssistente",
    entidadeId: registro.id,
    acao: "CRIAR",
    depois: { nome: registro.nome, prefixo: registro.prefixo },
  })

  return {
    id: registro.id,
    nome: registro.nome,
    prefixo: registro.prefixo,
    token: gerado.token,
    criadoEm: registro.criadoEm.toISOString(),
    url: "/api/mcp",
  }
}

export type ChamadaMcpRecente = {
  id: string
  tool: string
  status: string
  origemCliente: string | null
  quando: string
  tokenId: string
}

/** Últimas chamadas AssistenteMcp do tenant (Dono: todas; Gerente: só dos próprios tokens). Sem payload sensível. */
export async function listarUsoRecenteMcp(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  limite = 15,
) {
  exigirPermissao(papel)
  const take = Math.min(Math.max(limite, 1), 30)
  const tokensProprios =
    papel === "DONO"
      ? null
      : await prismaDoTenant(tenantId).tokenAssistente.findMany({
          where: { userId },
          select: { id: true },
        })
  const idsPermitidos = tokensProprios ? new Set(tokensProprios.map((t) => t.id)) : null

  const logs = await prismaDoTenant(tenantId).auditLog.findMany({
    where: { entidade: "AssistenteMcp" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: idsPermitidos ? take * 3 : take,
    select: { id: true, entidadeId: true, depois: true, createdAt: true },
  })

  const itens: ChamadaMcpRecente[] = []
  for (const log of logs) {
    if (idsPermitidos && !idsPermitidos.has(log.entidadeId)) continue
    const depois = log.depois && typeof log.depois === "object" && !Array.isArray(log.depois)
      ? log.depois as Record<string, unknown>
      : {}
    const tool = typeof depois.tool === "string" ? depois.tool : "—"
    const status = typeof depois.status === "string" ? depois.status : "—"
    const origemCliente = typeof depois.origemCliente === "string" ? depois.origemCliente : null
    itens.push({
      id: log.id,
      tool,
      status,
      origemCliente,
      quando: log.createdAt.toISOString(),
      tokenId: log.entidadeId,
    })
    if (itens.length >= take) break
  }
  return { itens }
}

export async function revogarTokenMcp(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  tokenId: string,
) {
  exigirPermissao(papel)
  const token = await prismaDoTenant(tenantId).tokenAssistente.findFirst({
    where: { id: tokenId, ...(papel === "DONO" ? {} : { userId }) },
    select: { id: true, revogadoEm: true, nome: true, prefixo: true },
  })
  if (!token) throw naoEncontrado("Token")
  if (token.revogadoEm) {
    return { id: token.id, jaRevogado: true as const }
  }

  await prismaDoTenant(tenantId).tokenAssistente.update({
    where: { id: token.id },
    data: { revogadoEm: new Date() },
  })

  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "TokenAssistente",
    entidadeId: token.id,
    acao: "CANCELAR",
    depois: { nome: token.nome, prefixo: token.prefixo },
  })

  return { id: token.id, jaRevogado: false as const }
}
