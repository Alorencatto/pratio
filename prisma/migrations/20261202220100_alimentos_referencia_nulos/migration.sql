-- A migration de nutrição passou a permitir macro ausente na projeção compatível.
-- Bancos que já a tinham aplicado antes dessa alteração continuavam com NOT NULL.
ALTER TABLE "alimentos_referencia"
  ALTER COLUMN "calorias" DROP NOT NULL,
  ALTER COLUMN "proteinas" DROP NOT NULL,
  ALTER COLUMN "carboidratos" DROP NOT NULL,
  ALTER COLUMN "gorduras" DROP NOT NULL,
  ALTER COLUMN "fibras" DROP NOT NULL;
