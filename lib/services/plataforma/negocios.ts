import { compararModulosComPlano } from "@/lib/domain/modulos"
import { naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { obterConsumoCreditosDoNegocio } from "@/lib/services/plataforma/creditos-do-negocio"
import { consultarUsoDoPlano, limitesEfetivosDoPlano } from "@/lib/services/uso-do-plano"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const LIMITE = 100

export interface LinhaDeNegocio {
  id: string
  nome: string
  slug: string
  status: string
  cortesia: boolean
  dono: string
  criadoEm: string
  trialAteEm: string | null
  plano: string | null
  statusAssinatura: string | null
  proximaCobrancaEm: string | null
  inadimplenteDesdeEm: string | null
}

/** RF-010 (mínimo): lista os negócios da plataforma. Somente equipe interna; quem chama valida `superAdmin`. */
export interface FiltrosDeNegocios {
  busca?: string
  status?: "TRIAL" | "ATIVO" | "SUSPENSO" | "CANCELADO"
  statusAssinatura?: "TRIAL" | "CORTESIA" | "ATIVA" | "INADIMPLENTE" | "CANCELADA"
  cursor?: string
  limite?: number
}

export async function listarNegocios(filtros: FiltrosDeNegocios = {}): Promise<{ linhas: LinhaDeNegocio[]; itens: LinhaDeNegocio[]; total: number; proximoCursor: string | null }> {
  const limite = Math.min(Math.max(filtros.limite ?? LIMITE, 1), LIMITE)
  const where = {
    ...(filtros.status ? { status: filtros.status } : {}),
    ...(filtros.statusAssinatura ? { assinatura: { status: filtros.statusAssinatura } } : {}),
    ...(filtros.busca ? { OR: [{ nome: { contains: filtros.busca, mode: "insensitive" as const } }, { slug: { contains: filtros.busca, mode: "insensitive" as const } }, { email: { contains: filtros.busca, mode: "insensitive" as const } }] } : {}),
  }
  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limite + 1,
      ...(filtros.cursor ? { skip: 1, cursor: { id: filtros.cursor } } : {}),
      include: { assinatura: { select: { status: true, proximaCobrancaEm: true, inadimplenteDesdeEm: true, plano: { select: { codigo: true } } } }, membros: { where: { papel: "DONO" }, take: 1, include: { user: { select: { email: true } } } } },
    }),
    prisma.tenant.count({ where }),
  ])
  const temMais = tenants.length > limite
  const pagina = temMais ? tenants.slice(0, limite) : tenants
  const linhas = pagina.map((t) => ({
    id: t.id,
    nome: t.nome,
    slug: t.slug,
    status: t.status,
    cortesia: t.assinatura?.status === "CORTESIA",
    dono: t.membros[0]?.user.email ?? "—",
    criadoEm: t.createdAt.toISOString(),
    trialAteEm: t.trialAteEm?.toISOString() ?? null,
    plano: t.assinatura?.plano.codigo ?? null,
    statusAssinatura: t.assinatura?.status ?? null,
    proximaCobrancaEm: t.assinatura?.proximaCobrancaEm?.toISOString() ?? null,
    inadimplenteDesdeEm: t.assinatura?.inadimplenteDesdeEm?.toISOString() ?? null,
  }))
  return {
    total,
    proximoCursor: temMais ? pagina.at(-1)?.id ?? null : null,
    itens: linhas,
    linhas,
  }
}

/** RF-010: detalhe do negócio para o backoffice da plataforma. */
export async function obterNegocioPlataforma(tenantId: string, agora = new Date()) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: {
      assinatura: {
        include: {
          plano: {
            select: {
              id: true, codigo: true, nome: true, precoMensalCentavos: true,
              limitePedidosMes: true, limiteProdutos: true, limiteMembros: true,
              limiteCreditosAssistenteMes: true, modulosIncluidos: true, ativo: true,
            },
          },
        },
      },
      membros: {
        where: { papel: "DONO", ativo: true },
        take: 1,
        include: { user: { select: { id: true, email: true, nome: true, telefone: true } } },
      },
      modulos: { select: { modulo: true, ativo: true } },
    },
  })
  if (!tenant) throw naoEncontrado("Negócio")

  const membrosIds = (await prisma.membership.findMany({
    where: { tenantId, ativo: true },
    select: { userId: true },
  })).map((m) => m.userId)

  const [ultimoPedido, ultimoLogin, ultimaSessao, cardapioPublicado, produtoComCusto, uso, creditos] = await Promise.all([
    prisma.pedido.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      select: { id: true, numero: true, createdAt: true },
    }),
    membrosIds.length
      ? prisma.user.findFirst({
          where: { id: { in: membrosIds }, ultimoLoginEm: { not: null } },
          orderBy: { ultimoLoginEm: "desc" },
          select: { ultimoLoginEm: true, email: true },
        })
      : Promise.resolve(null),
    membrosIds.length
      ? prisma.sessao.findFirst({
          where: { userId: { in: membrosIds } },
          orderBy: { lastUsedAt: "desc" },
          select: { lastUsedAt: true },
        })
      : Promise.resolve(null),
    prisma.cardapio.findFirst({
      where: { tenantId, publicado: true },
      select: { id: true, publicadoEm: true },
      orderBy: { publicadoEm: "desc" },
    }),
    prisma.produto.findFirst({
      where: { tenantId, ativo: true, custoTotalCentavos: { gt: 0 } },
      select: { id: true },
    }),
    tenant.assinatura
      ? prismaDoTenant(tenantId).$transaction((tx) =>
          consultarUsoDoPlano(tx, tenant.timezone, agora, tenant.assinatura!.plano, tenant.assinatura!),
        )
      : Promise.resolve(null),
    obterConsumoCreditosDoNegocio(tenantId, { agora }),
  ])

  const ultimoAcessoEm = [
    ultimoLogin?.ultimoLoginEm?.getTime() ?? 0,
    ultimaSessao?.lastUsedAt.getTime() ?? 0,
  ].reduce((a, b) => Math.max(a, b), 0)

  const ativos = tenant.modulos.filter((m) => m.ativo).map((m) => m.modulo)
  const inclusos = tenant.assinatura?.plano.modulosIncluidos ?? []
  const modulos = compararModulosComPlano(ativos, inclusos)
  const limites = tenant.assinatura
    ? limitesEfetivosDoPlano(tenant.assinatura.plano, tenant.assinatura)
    : null

  return {
    identidade: {
      id: tenant.id,
      nome: tenant.nome,
      slug: tenant.slug,
      status: tenant.status,
      dono: tenant.membros[0]?.user.email ?? "—",
      donoNome: tenant.membros[0]?.user.nome ?? null,
      email: tenant.email,
      telefone: tenant.telefone,
      tipoOperacao: tenant.tipoOperacao,
      timezone: tenant.timezone,
      criadoEm: tenant.createdAt.toISOString(),
      trialAteEm: tenant.trialAteEm?.toISOString() ?? null,
    },
    assinatura: tenant.assinatura ? {
      id: tenant.assinatura.id,
      status: tenant.assinatura.status,
      plano: tenant.assinatura.plano,
      gateway: tenant.assinatura.gateway,
      gatewayClienteId: tenant.assinatura.gatewayClienteId,
      gatewayAssinaturaId: tenant.assinatura.gatewayAssinaturaId,
      inicioEm: tenant.assinatura.inicioEm.toISOString(),
      proximaCobrancaEm: tenant.assinatura.proximaCobrancaEm?.toISOString() ?? null,
      canceladaEm: tenant.assinatura.canceladaEm?.toISOString() ?? null,
      inadimplenteDesdeEm: tenant.assinatura.inadimplenteDesdeEm?.toISOString() ?? null,
      overrides: {
        limitePedidosMesOverride: tenant.assinatura.limitePedidosMesOverride,
        limiteProdutosOverride: tenant.assinatura.limiteProdutosOverride,
        limiteMembrosOverride: tenant.assinatura.limiteMembrosOverride,
      },
      limitesEfetivos: limites,
    } : null,
    uso,
    modulos: {
      comparacao: modulos,
      temDivergencia: modulos.some((m) => m.diverge),
    },
    saude: {
      ultimoPedidoEm: ultimoPedido?.createdAt.toISOString() ?? null,
      ultimoPedidoNumero: ultimoPedido?.numero ?? null,
      ultimoAcessoEm: ultimoAcessoEm > 0 ? new Date(ultimoAcessoEm).toISOString() : null,
      publicouCardapio: Boolean(cardapioPublicado),
      cardapioPublicadoEm: cardapioPublicado?.publicadoEm?.toISOString() ?? null,
      temProdutoComCusto: Boolean(produtoComCusto),
    },
    creditos,
  }
}

export async function listarAuditoriaDoNegocio(tenantId: string, cursor?: string, limite = 30) {
  const existe = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } })
  if (!existe) throw naoEncontrado("Negócio")
  const take = Math.min(Math.max(limite, 1), 50)
  const logs = await prisma.auditLog.findMany({
    where: { tenantId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    select: {
      id: true, userId: true, entidade: true, entidadeId: true, acao: true,
      antes: true, depois: true, createdAt: true,
    },
  })
  const temMais = logs.length > take
  const pagina = temMais ? logs.slice(0, take) : logs
  const userIds = [...new Set(pagina.map((l) => l.userId).filter(Boolean))] as string[]
  const users = userIds.length
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true, nome: true } })
    : []
  const porId = new Map(users.map((u) => [u.id, u]))
  return {
    itens: pagina.map((log) => ({
      id: log.id,
      entidade: log.entidade,
      entidadeId: log.entidadeId,
      acao: log.acao,
      antes: log.antes,
      depois: log.depois,
      criadoEm: log.createdAt.toISOString(),
      autor: log.userId ? porId.get(log.userId)?.email ?? log.userId : null,
      autorNome: log.userId ? porId.get(log.userId)?.nome ?? null : null,
    })),
    proximoCursor: temMais ? pagina.at(-1)?.id ?? null : null,
  }
}
