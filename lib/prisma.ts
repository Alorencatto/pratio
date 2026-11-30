import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "@/lib/generated/prisma/client"

/**
 * Client Prisma BRUTO (sem isolamento de tenant).
 *
 * Importe-o somente de `lib/tenant/**`, `lib/auth/**`, `lib/services/plataforma/**`,
 * `prisma/seed.ts` e dos testes. A regra é imposta por ESLint (`no-restricted-imports`).
 * Todo acesso a dados de negócio passa por `prismaDoTenant(tenantId)` (seção 8.1).
 */
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient }

function criarClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL não está definida. Copie .env.example para .env.")
  }
  const adapter = new PrismaPg({ connectionString })
  return new PrismaClient({ adapter })
}

export const prisma = globalParaPrisma.prisma ?? criarClient()

if (process.env.NODE_ENV !== "production") {
  globalParaPrisma.prisma = prisma
}
