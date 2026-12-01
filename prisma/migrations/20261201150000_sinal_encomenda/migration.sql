ALTER TABLE "tenants" ADD COLUMN "sinalPadraoPercentual" INTEGER NOT NULL DEFAULT 0 CHECK ("sinalPadraoPercentual" BETWEEN 0 AND 100);
ALTER TABLE "cardapios" ADD COLUMN "sinalPercentual" INTEGER CHECK ("sinalPercentual" BETWEEN 0 AND 100);
ALTER TABLE "pedidos" ADD COLUMN "sinalPercentual" INTEGER NOT NULL DEFAULT 0 CHECK ("sinalPercentual" BETWEEN 0 AND 100),
  ADD COLUMN "sinalCentavos" INTEGER NOT NULL DEFAULT 0 CHECK ("sinalCentavos" >= 0);
