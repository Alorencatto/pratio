import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { Prisma } from "@/lib/generated/prisma/client"

/**
 * Próximo número de uma sequência por tenant (ex.: `pedido` → 1, 2, 3...). Atômico: um único
 * `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, seguro sob concorrência. SQL cru sempre com
 * `"tenantId" = $1` (seção 8.1).
 */
export async function proximoNumero(tenantId: string, chave: string, transacao?: Prisma.TransactionClient): Promise<number> {
  // Evita união `TransactionClient | client-estendido`: no Prisma 7 isso estoura a profundidade de tipos (TS2321) no `next build`.
  if (transacao) return incrementarContador(transacao, tenantId, chave)
  return incrementarContador(prismaDoTenant(tenantId) as unknown as Prisma.TransactionClient, tenantId, chave)
}

async function incrementarContador(db: Prisma.TransactionClient, tenantId: string, chave: string): Promise<number> {
  const linhas = await db.$queryRaw<{ valor: number }[]>`
    INSERT INTO contadores_sequenciais ("tenantId", chave, valor, "updatedAt")
    VALUES (${tenantId}, ${chave}, 1, NOW())
    ON CONFLICT ("tenantId", chave)
    DO UPDATE SET valor = contadores_sequenciais.valor + 1, "updatedAt" = NOW()
    WHERE contadores_sequenciais."tenantId" = ${tenantId}
    RETURNING valor`
  const valor = linhas[0]?.valor
  if (typeof valor !== "number") throw new Error(`Falha ao obter o próximo número de "${chave}".`)
  return valor
}
