import { prisma } from "@/lib/prisma"

const LIMITE = 100

export interface LinhaDeNegocio {
  id: string
  nome: string
  slug: string
  status: string
  assinaturaStatus: string | null
  planoNome: string | null
  convitePendente: boolean
  pedidosTotal: number
  produtosAtivos: number
  criadoEm: string
  trialAteEm: string | null
}

/**
 * RF-010 (#27): lista os negócios da plataforma com status e métricas operacionais mínimas,
 * sem expor PII desnecessária na listagem geral. Quem chama valida `superAdmin`.
 */
export async function listarNegocios(): Promise<{ linhas: LinhaDeNegocio[]; total: number }> {
  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      take: LIMITE,
      select: {
        id: true,
        nome: true,
        slug: true,
        status: true,
        createdAt: true,
        trialAteEm: true,
        assinatura: { select: { status: true, plano: { select: { nome: true } } } },
        convites: { where: { aceitoEm: null, expiraEm: { gt: new Date() } }, select: { id: true }, take: 1 },
        _count: {
          select: {
            pedidos: true,
            produtos: { where: { ativo: true } },
          },
        },
      },
    }),
    prisma.tenant.count(),
  ])
  return {
    total,
    linhas: tenants.map((t) => ({
      id: t.id,
      nome: t.nome,
      slug: t.slug,
      status: t.status,
      assinaturaStatus: t.assinatura?.status ?? null,
      planoNome: t.assinatura?.plano.nome ?? null,
      convitePendente: t.convites.length > 0,
      pedidosTotal: t._count.pedidos,
      produtosAtivos: t._count.produtos,
      criadoEm: t.createdAt.toISOString(),
      trialAteEm: t.trialAteEm?.toISOString() ?? null,
    })),
  }
}
