import { prisma } from "@/lib/prisma"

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
