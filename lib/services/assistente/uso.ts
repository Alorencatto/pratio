import { TZDate } from "@date-fns/tz"
import type { z } from "zod"

import { limiteDeRetencaoDoTexto } from "@/lib/domain/auditoria-assistente"
import { hojeNoFuso, somarDias, type ISODateString } from "@/lib/domain/datas"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { esquemaQueryUsoAssistente } from "@/lib/schemas/assistente"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

function meiaNoite(data: ISODateString, timezone: string): Date {
  const [ano, mes, dia] = data.split("-").map(Number)
  return new Date(new TZDate(ano, mes - 1, dia, timezone).getTime())
}

export async function consultarUsoDoAssistente(
  tenantId: string,
  filtros: z.output<typeof esquemaQueryUsoAssistente>,
) {
  const db = prismaDoTenant(tenantId)
  const { timezone } = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  const hoje = hojeNoFuso(timezone)
  const de = filtros.de ?? `${hoje.slice(0, 7)}-01` as ISODateString
  const ate = filtros.ate ?? hoje
  if (ate < de || ate > somarDias(de, 365)) {
    throw new ErroDeNegocio(422, "PERIODO_INVALIDO", "Informe um período de até 366 dias.")
  }
  const ocorreuEm = {
    gte: meiaNoite(de, timezone),
    lt: meiaNoite(somarDias(ate, 1), timezone),
  }
  const [mensagens, chamadas] = await Promise.all([
    db.mensagemAssistente.groupBy({
      by: ["userId", "direcao"],
      where: { ocorreuEm, userId: filtros.userId },
      _count: { _all: true },
    }),
    db.chamadaModeloAssistente.groupBy({
      by: ["userId", "modelo", "provedor", "moeda", "origemCusto"],
      where: { ocorreuEm, userId: filtros.userId, modelo: filtros.modelo },
      _count: { _all: true, tokensTotal: true },
      _sum: { tokensEntrada: true, tokensSaida: true, tokensTotal: true, custoEmMicrounidades: true },
    }),
  ])
  const userIds = [...new Set([...mensagens, ...chamadas].map(({ userId }) => userId))]
  const membros = await db.membership.findMany({
    where: { userId: { in: userIds } },
    select: { userId: true, user: { select: { nome: true } } },
  })
  return {
    periodo: { de, ate },
    usuarios: membros.map(({ userId, user }) => ({ id: userId, nome: user.nome })),
    mensagens: mensagens.map(({ userId, direcao, _count }) => ({ userId, direcao, total: _count._all })),
    chamadas: chamadas.map(({ _sum, _count, ...grupo }) => ({
      ...grupo,
      total: _count._all,
      chamadasComTotalDeTokens: _count.tokensTotal,
      tokensEntrada: _sum.tokensEntrada,
      tokensSaida: _sum.tokensSaida,
      tokensTotal: _sum.tokensTotal,
      custoEmMicrounidades: _sum.custoEmMicrounidades?.toString() ?? null,
    })),
  }
}

export async function listarMensagensDoAssistente(tenantId: string, filtros: { userId?: string; cursor?: string }) {
  const db = prismaDoTenant(tenantId)
  const where = { userId: filtros.userId }
  const cursor = filtros.cursor
    ? await db.mensagemAssistente.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } })
    : null
  if (filtros.cursor && !cursor) throw naoEncontrado("Cursor")

  const mensagens = await db.mensagemAssistente.findMany({
    where,
    ...(cursor ? { cursor, skip: 1 } : {}),
    orderBy: [{ ocorreuEm: "desc" }, { id: "desc" }],
    take: LIMITE_PADRAO_LISTA + 1,
    select: { id: true, userId: true, interacaoId: true, direcao: true, status: true, texto: true, ocorreuEm: true },
  })
  const pagina = mensagens.slice(0, LIMITE_PADRAO_LISTA)
  const limite = limiteDeRetencaoDoTexto()
  return {
    mensagens: pagina.map((mensagem) => ({
      ...mensagem,
      texto: mensagem.ocorreuEm > limite ? mensagem.texto : null,
    })),
    proximoCursor: mensagens.length > LIMITE_PADRAO_LISTA ? pagina.at(-1)?.id : null,
  }
}
