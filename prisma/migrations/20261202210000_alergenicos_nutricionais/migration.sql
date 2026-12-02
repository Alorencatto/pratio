CREATE TYPE "EstadoAlergenico" AS ENUM ('CONTEM', 'PODE_CONTER', 'DESCONHECIDO', 'NAO_CONTEM');
CREATE TYPE "OrigemAlergenico" AS ENUM ('DECLARACAO', 'DERIVADO', 'MANUAL');
CREATE TYPE "EstadoRevisaoAlergenica" AS ENUM ('PENDENTE', 'REVISADO');

ALTER TABLE "produtos"
  ADD COLUMN "estadoAlergenico" "EstadoRevisaoAlergenica" NOT NULL DEFAULT 'PENDENTE',
  ADD COLUMN "hashAlergenicos" TEXT,
  ADD COLUMN "alergenicosRevisadoEm" TIMESTAMP(3);

CREATE TABLE "insumos_alergenicos" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "insumoId" TEXT NOT NULL,
  "chave" TEXT NOT NULL,
  "estado" "EstadoAlergenico" NOT NULL,
  "origem" "OrigemAlergenico" NOT NULL,
  "observacao" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "insumos_alergenicos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "produtos_alergenicos" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "produtoId" TEXT NOT NULL,
  "chave" TEXT NOT NULL,
  "estado" "EstadoAlergenico" NOT NULL,
  "origem" "OrigemAlergenico" NOT NULL,
  "fonte" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "produtos_alergenicos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "insumos_alergenicos_tenantId_insumoId_chave_key" ON "insumos_alergenicos"("tenantId", "insumoId", "chave");
CREATE INDEX "insumos_alergenicos_tenantId_insumoId_idx" ON "insumos_alergenicos"("tenantId", "insumoId");
CREATE UNIQUE INDEX "produtos_alergenicos_tenantId_produtoId_chave_key" ON "produtos_alergenicos"("tenantId", "produtoId", "chave");
CREATE INDEX "produtos_alergenicos_tenantId_produtoId_idx" ON "produtos_alergenicos"("tenantId", "produtoId");

ALTER TABLE "insumos_alergenicos" ADD CONSTRAINT "insumos_alergenicos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "insumos_alergenicos" ADD CONSTRAINT "insumos_alergenicos_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "produtos_alergenicos" ADD CONSTRAINT "produtos_alergenicos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "produtos_alergenicos" ADD CONSTRAINT "produtos_alergenicos_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
