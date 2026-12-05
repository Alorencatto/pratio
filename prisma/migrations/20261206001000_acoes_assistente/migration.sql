CREATE TABLE "acoes_assistente" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "vinculoId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "chatId" TEXT NOT NULL,
  "chavePreparo" TEXT NOT NULL,
  "tipo" TEXT NOT NULL,
  "parametros" JSONB NOT NULL,
  "previa" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDENTE',
  "expiraEm" TIMESTAMP(3) NOT NULL,
  "executadaEm" TIMESTAMP(3),
  "resultado" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "acoes_assistente_preparo_key" ON "acoes_assistente"("tenantId", "vinculoId", "chavePreparo");
CREATE INDEX "acoes_assistente_vinculo_status_idx" ON "acoes_assistente"("tenantId", "vinculoId", "status");
