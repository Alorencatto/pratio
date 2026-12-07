import {
  estadoDosCreditosAssistente,
  limiteEfetivoDeCreditos,
  mesCivilNoFuso,
} from "@/lib/domain/creditos-assistente"
import { estadoDoLimite, intervaloDoMesCivil } from "@/lib/domain/uso-do-plano"
import { conflito } from "@/lib/http/erros"
import { resolverTrial } from "@/lib/services/resolver-trial"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

export async function consultarUsoDoPlano(
  db: TransacaoDoTenant,
  fuso: string,
  agora: Date,
  plano: {
    limitePedidosMes: number | null
    limiteProdutos: number | null
    limiteMembros: number | null
    limiteCreditosAssistenteMes?: number | null
  },
) {
  const mes = intervaloDoMesCivil(agora, fuso)
  const mesRef = mesCivilNoFuso(agora, fuso)
  const [pedidos, produtos, membros, convites, consumos, extras] = await Promise.all([
    db.pedido.count({ where: { createdAt: mes } }),
    db.produto.count({ where: { ativo: true } }),
    db.membership.count({ where: { ativo: true } }),
    db.convite.count({ where: { aceitoEm: null, expiraEm: { gt: agora } } }),
    db.consumoCreditoAssistente.aggregate({ where: { createdAt: mes }, _sum: { creditos: true } }),
    db.creditoExtraAssistente.aggregate({ where: { mesReferencia: mesRef }, _sum: { quantidade: true } }),
  ])
  const limiteCreditos = limiteEfetivoDeCreditos(
    plano.limiteCreditosAssistenteMes ?? null,
    extras._sum.quantidade ?? 0,
  )
  return {
    pedidos: estadoDoLimite(pedidos, plano.limitePedidosMes),
    produtos: estadoDoLimite(produtos, plano.limiteProdutos),
    membros: estadoDoLimite(membros + convites, plano.limiteMembros),
    creditosAssistente: estadoDosCreditosAssistente(consumos._sum.creditos ?? 0, limiteCreditos),
  }
}

type Recurso = "pedidos" | "produtos" | "membros"

export async function travarCriacaoNoPlano(db: TransacaoDoTenant, tenantId: string) {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`limites-saas:${tenantId}`}))`
}

/** Use na mesma transação da criação, após travar o contador do negócio. */
export async function exigirCriacaoNoPlano(db: TransacaoDoTenant, tenantId: string, recurso?: Recurso, agora = new Date()) {
  const tenant = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { status: true, timezone: true } })
  if (tenant.status === "SUSPENSO" || tenant.status === "CANCELADO") {
    throw conflito("NEGOCIO_INDISPONIVEL", "O negócio está indisponível para novos registros.")
  }
  if (!recurso) return
  await resolverTrial(db, tenantId, agora)
  const assinatura = await db.assinaturaSaas.findUnique({
    where: { tenantId }, select: { plano: { select: { limitePedidosMes: true, limiteProdutos: true, limiteMembros: true } } },
  })
  if (!assinatura) return
  const { limitePedidosMes, limiteProdutos, limiteMembros } = assinatura.plano
  const limite = { pedidos: limitePedidosMes, produtos: limiteProdutos, membros: limiteMembros }[recurso]
  if (limite === null) return

  const filtros = { aceitoEm: null, expiraEm: { gt: agora } }
  const usado = recurso === "pedidos" ? await db.pedido.count({ where: { createdAt: intervaloDoMesCivil(agora, tenant.timezone) } })
    : recurso === "produtos" ? await db.produto.count({ where: { ativo: true } })
      : await db.membership.count({ where: { ativo: true } }) + await db.convite.count({ where: filtros })
  if (usado >= limite) throw conflito(`LIMITE_DE_${recurso.toUpperCase()}`, `O limite de ${recurso} do seu plano foi atingido.`)
}
