import { PLANOS_SAAS } from "@/lib/config/planos"
import {
  estadoDosCreditosAssistente,
  inicioDoProximoMesCivil,
  limiteEfetivoDeCreditos,
  mesCivilNoFuso,
} from "@/lib/domain/creditos-assistente"
import { intervaloDoMesCivil } from "@/lib/domain/uso-do-plano"
import { naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"

/** Evita “ilimitado” quando o banco ficou sem o seed do limite (#180). */
function limiteCreditosDoCatalogo(codigo: string | undefined, doBanco: number | null | undefined) {
  if (doBanco !== null && doBanco !== undefined) return doBanco
  return PLANOS_SAAS.find((p) => p.codigo === codigo)?.limiteCreditosAssistenteMes ?? null
}

/** Créditos do assistente no mês civil do tenant: resumo vs plano + linhas por mensagem. */
export async function obterConsumoCreditosDoNegocio(
  tenantId: string,
  opcoes: { agora?: Date; cursor?: string; limite?: number } = {},
) {
  const agora = opcoes.agora ?? new Date()
  const take = Math.min(Math.max(opcoes.limite ?? 30, 1), 50)
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      timezone: true,
      assinatura: { select: { plano: { select: { codigo: true, nome: true, limiteCreditosAssistenteMes: true } } } },
    },
  })
  if (!tenant) throw naoEncontrado("Negócio")

  const mes = intervaloDoMesCivil(agora, tenant.timezone)
  const mesRef = mesCivilNoFuso(agora, tenant.timezone)
  const whereMes = { tenantId, createdAt: mes }

  const [agregado, porTipo, extras, consumos] = await Promise.all([
    prisma.consumoCreditoAssistente.aggregate({ where: whereMes, _sum: { creditos: true }, _count: true }),
    prisma.consumoCreditoAssistente.groupBy({
      by: ["tipo"],
      where: whereMes,
      _sum: { creditos: true },
      _count: { _all: true },
    }),
    prisma.creditoExtraAssistente.aggregate({
      where: { tenantId, mesReferencia: mesRef },
      _sum: { quantidade: true },
    }),
    prisma.consumoCreditoAssistente.findMany({
      where: whereMes,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: take + 1,
      ...(opcoes.cursor ? { skip: 1, cursor: { id: opcoes.cursor } } : {}),
      select: { id: true, userId: true, mensagemId: true, tipo: true, creditos: true, createdAt: true },
    }),
  ])

  const temMais = consumos.length > take
  const pagina = temMais ? consumos.slice(0, take) : consumos
  const userIds = [...new Set(pagina.map((c) => c.userId))]
  const mensagemIds = pagina.map((c) => c.mensagemId)
  const [users, mensagens] = await Promise.all([
    userIds.length
      ? prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true, nome: true } })
      : Promise.resolve([]),
    mensagemIds.length
      ? prisma.mensagemAssistente.findMany({
          where: { tenantId, mensagemId: { in: mensagemIds }, direcao: "ENTRADA" },
          select: { mensagemId: true, texto: true, canal: true },
          orderBy: { ocorreuEm: "desc" },
        })
      : Promise.resolve([]),
  ])
  const porUser = new Map(users.map((u) => [u.id, u]))
  const porMensagem = new Map<string, { texto: string | null; canal: string }>()
  for (const m of mensagens) {
    if (!porMensagem.has(m.mensagemId)) porMensagem.set(m.mensagemId, { texto: m.texto, canal: m.canal })
  }

  const usado = agregado._sum.creditos ?? 0
  const extrasMes = extras._sum.quantidade ?? 0
  const limitePlano = limiteCreditosDoCatalogo(
    tenant.assinatura?.plano.codigo,
    tenant.assinatura?.plano.limiteCreditosAssistenteMes,
  )
  const limite = limiteEfetivoDeCreditos(limitePlano, extrasMes)
  const saldo = estadoDosCreditosAssistente(usado, limite)

  return {
    mesReferencia: mesRef,
    renovaEm: inicioDoProximoMesCivil(agora, tenant.timezone).toISOString(),
    plano: tenant.assinatura?.plano ?? null,
    limitePlano,
    extrasMes,
    ...saldo,
    totalConsumos: agregado._count,
    porTipo: porTipo.map((linha) => ({
      tipo: linha.tipo,
      quantidade: linha._count._all,
      creditos: linha._sum.creditos ?? 0,
    })),
    itens: pagina.map((c) => ({
      id: c.id,
      mensagemId: c.mensagemId,
      tipo: c.tipo,
      creditos: c.creditos,
      criadoEm: c.createdAt.toISOString(),
      autor: porUser.get(c.userId)?.email ?? c.userId,
      autorNome: porUser.get(c.userId)?.nome ?? null,
      canal: porMensagem.get(c.mensagemId)?.canal ?? null,
      trecho: porMensagem.get(c.mensagemId)?.texto?.slice(0, 120) ?? null,
    })),
    proximoCursor: temMais ? pagina.at(-1)?.id ?? null : null,
  }
}
