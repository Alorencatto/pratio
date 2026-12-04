ALTER TABLE "config_financeira" ADD COLUMN "limiteAlertaInflacaoPercent" DECIMAL(5,2) NOT NULL DEFAULT 10;

CREATE TABLE "alertas_inflacao_insumo" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "dados" JSONB NOT NULL,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dispensadoEm" TIMESTAMP(3),
  CONSTRAINT "alertas_inflacao_insumo_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "alertas_inflacao_insumo_tenantId_dispensadoEm_criadoEm_idx" ON "alertas_inflacao_insumo"("tenantId", "dispensadoEm", "criadoEm");
ALTER TABLE "alertas_inflacao_insumo" ADD CONSTRAINT "alertas_inflacao_insumo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
