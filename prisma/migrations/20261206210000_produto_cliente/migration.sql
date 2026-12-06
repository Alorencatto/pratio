-- RF-203 revisão / #167: produto personalizado com cliente opcional.
-- Unicidade de nome por escopo (D1 B): genéricos entre si; personalizados no mesmo cliente.
-- Idempotente: bancos de teste podem já ter tentado uma variante anterior.

ALTER TABLE "produtos" ADD COLUMN IF NOT EXISTS "clienteId" TEXT;

DROP INDEX IF EXISTS "produtos_tenantId_nome_key";
DROP INDEX IF EXISTS "produtos_generico_tenantId_nome_key";
DROP INDEX IF EXISTS "produtos_cliente_tenantId_clienteId_nome_key";
DROP INDEX IF EXISTS "produtos_genericos_tenantId_nome_key";
DROP INDEX IF EXISTS "produtos_personalizados_tenantId_clienteId_nome_key";

CREATE UNIQUE INDEX "produtos_genericos_tenantId_nome_key"
  ON "produtos"("tenantId", "nome")
  WHERE "clienteId" IS NULL;

CREATE UNIQUE INDEX "produtos_personalizados_tenantId_clienteId_nome_key"
  ON "produtos"("tenantId", "clienteId", "nome")
  WHERE "clienteId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "produtos_tenantId_clienteId_idx" ON "produtos"("tenantId", "clienteId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'produtos_clienteId_fkey'
  ) THEN
    ALTER TABLE "produtos"
      ADD CONSTRAINT "produtos_clienteId_fkey"
      FOREIGN KEY ("clienteId") REFERENCES "clientes"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
