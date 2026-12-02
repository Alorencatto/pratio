import { prisma } from "@/lib/prisma"

import { aplicarTenant } from "./regras-de-tenant"

type Args = Record<string, unknown>

/**
 * Client Prisma isolado por tenant (seção 8.1). Todo acesso a dados de negócio passa por aqui.
 *
 * Limites (regras obrigatórias): não alcança nested writes (preencha `tenantId` nos filhos) nem
 * `$queryRaw`/`$executeRaw` (use sempre `"tenantId" = $1`).
 */
export function prismaDoTenant(tenantId: string) {
  if (typeof tenantId !== "string" || tenantId.length === 0) {
    throw new Error("prismaDoTenant exige um tenantId (vindo da sessão).")
  }
  return prisma.$extends({
    name: "tenant",
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          return query(aplicarTenant(model, operation, args as Args | undefined, tenantId))
        },
      },
    },
  })
}

export type PrismaDoTenant = ReturnType<typeof prismaDoTenant>

export type TransacaoDoTenant = Parameters<Parameters<PrismaDoTenant["$transaction"]>[0]>[0]
