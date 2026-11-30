ALTER TABLE "pedidos"
  ADD COLUMN "chaveIdempotencia" TEXT,
  ADD COLUMN "hashIdempotencia" TEXT;

CREATE UNIQUE INDEX "pedidos_tenantId_chaveIdempotencia_key"
  ON "pedidos"("tenantId", "chaveIdempotencia");
