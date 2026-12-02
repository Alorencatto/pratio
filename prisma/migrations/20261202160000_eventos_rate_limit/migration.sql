-- Telemetria (Onda 3)
CREATE TABLE IF NOT EXISTS "EventoProduto" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "propriedades" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoProduto_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EventoProduto_tenantId_nome_idx" ON "EventoProduto"("tenantId", "nome");
CREATE INDEX "EventoProduto_tenantId_createdAt_idx" ON "EventoProduto"("tenantId", "createdAt");

-- Rate limit em Postgres (Onda 4)
CREATE TABLE IF NOT EXISTS "RateLimitJanela" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RateLimitJanela_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RateLimitJanela_chave_createdAt_idx" ON "RateLimitJanela"("chave", "createdAt");
