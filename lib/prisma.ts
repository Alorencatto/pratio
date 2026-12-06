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
  // Cada instância na Vercel é efêmera. O pool padrão do `pg` (10) abre conexões demais
  // quando a URL ainda é a direta; com o host "-pooler" do Neon, uma conexão por instância basta.
  const adapter = new PrismaPg({
    connectionString,
    max: process.env.NODE_ENV === "production" ? 1 : 10,
    connectionTimeoutMillis: 20_000,
    idleTimeoutMillis: 10_000,
  })
  return new PrismaClient({ adapter })
}

function obterClient(): PrismaClient {
  if (!globalParaPrisma.prisma) globalParaPrisma.prisma = criarClient()
  return globalParaPrisma.prisma
}

// Rotas importam serviços durante a coleta do build. Adie a leitura de
// DATABASE_URL até o primeiro uso real do client, dentro de uma requisição.
export const prisma = new Proxy({} as PrismaClient, {
  get(_alvo, propriedade) {
    const client = obterClient()
    const valor = Reflect.get(client, propriedade, client) as unknown
    return typeof valor === "function" ? valor.bind(client) : valor
  },
})
