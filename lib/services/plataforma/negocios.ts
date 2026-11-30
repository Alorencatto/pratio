import { prisma } from "@/lib/prisma"

const LIMITE = 100

export interface LinhaDeNegocio {
  id: string
  nome: string
  slug: string
  status: string
  dono: string
  criadoEm: string
  trialAteEm: string | null
}

/** RF-010 (mínimo): lista os negócios da plataforma. Somente equipe interna; quem chama valida `superAdmin`. */
export async function listarNegocios(): Promise<{ linhas: LinhaDeNegocio[]; total: number }> {
  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      take: LIMITE,
      include: { membros: { where: { papel: "DONO" }, take: 1, include: { user: { select: { email: true } } } } },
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
      dono: t.membros[0]?.user.email ?? "—",
      criadoEm: t.createdAt.toISOString(),
      trialAteEm: t.trialAteEm?.toISOString() ?? null,
    })),
  }
}
