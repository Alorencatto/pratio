-- AlterEnum
ALTER TYPE "CanalAssistente" ADD VALUE 'MCP';

-- CreateTable
CREATE TABLE "tokens_assistente" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "prefixo" TEXT NOT NULL,
    "escopos" TEXT[] DEFAULT ARRAY['leitura']::TEXT[],
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimoUsoEm" TIMESTAMP(3),
    "ultimaOrigemCliente" TEXT,
    "revogadoEm" TIMESTAMP(3),
    "expiraEm" TIMESTAMP(3),

    CONSTRAINT "tokens_assistente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tokens_assistente_tokenHash_key" ON "tokens_assistente"("tokenHash");

-- CreateIndex
CREATE INDEX "tokens_assistente_tenantId_idx" ON "tokens_assistente"("tenantId");

-- CreateIndex
CREATE INDEX "tokens_assistente_tenantId_userId_idx" ON "tokens_assistente"("tenantId", "userId");

-- AddForeignKey
ALTER TABLE "tokens_assistente" ADD CONSTRAINT "tokens_assistente_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokens_assistente" ADD CONSTRAINT "tokens_assistente_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
