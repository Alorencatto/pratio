import { prisma } from "@/lib/prisma"

/**
 * O slug é único no sistema inteiro, mas o client do tenant só enxerga o próprio `Tenant` (seção 8.1).
 * Esta checagem fica na plataforma e devolve só um booleano: nenhum dado de outro negócio sai daqui.
 */
export async function slugEstaEmUso(slug: string, tenantAtual: string): Promise<boolean> {
  const achado = await prisma.tenant.findFirst({
    where: { slug, NOT: { id: tenantAtual } },
    select: { id: true },
  })
  return achado !== null
}
