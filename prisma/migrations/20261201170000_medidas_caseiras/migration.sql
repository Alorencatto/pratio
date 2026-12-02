ALTER TABLE "insumos" ADD COLUMN "xicaraNaBase" DECIMAL(12,3) CHECK ("xicaraNaBase" > 0),
  ADD COLUMN "colherNaBase" DECIMAL(12,3) CHECK ("colherNaBase" > 0);
