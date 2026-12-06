-- RF-203 (#167): produto pode ser personalizado para um cliente.
-- Nome único por escopo: genérico contra genérico e personalizado contra o mesmo cliente.

ALTER TABLE "produtos" ADD COLUMN "clienteId" TEXT;

DROP INDEX "produtos_tenantId_nome_key";

CREATE INDEX "produtos_tenantId_clienteId_idx" ON "produtos"("tenantId", "clienteId");

CREATE UNIQUE INDEX "produtos_generico_tenantId_nome_key" ON "produtos"("tenantId", "nome") WHERE "clienteId" IS NULL;

CREATE UNIQUE INDEX "produtos_cliente_tenantId_clienteId_nome_key" ON "produtos"("tenantId", "clienteId", "nome") WHERE "clienteId" IS NOT NULL;

ALTER TABLE "produtos" ADD CONSTRAINT "produtos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
