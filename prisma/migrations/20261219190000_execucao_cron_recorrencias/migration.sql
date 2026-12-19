-- Registro durável das execuções do cron de recorrências (RF-411, #158).
CREATE TABLE "execucoes_cron" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "resultado" TEXT NOT NULL,
    "gerados" INTEGER,
    "falhas" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execucoes_cron_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "execucoes_cron_nome_createdAt_idx" ON "execucoes_cron"("nome", "createdAt");
