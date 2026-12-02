ALTER TABLE "assinaturas_saas"
  ADD COLUMN "inadimplenteDesdeEm" TIMESTAMP(3),
  ADD COLUMN "suspenderEm" TIMESTAMP(3);

UPDATE "planos_saas"
SET "precoMensalCentavos" = 3990
WHERE "codigo" = 'essencial';
