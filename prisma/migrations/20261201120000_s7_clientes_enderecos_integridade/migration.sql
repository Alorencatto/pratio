-- RF-701 / RF-603 / ADR 0016: integridade de endereços de cliente por tenant,
-- endereço padrão único por cliente e índice para agenda de entregas por data.
-- Migration aditiva e compatível com registros existentes de clientes e pedidos.

-- Chave composta em clientes para impedir endereço apontando para cliente de outro tenant.
CREATE UNIQUE INDEX "clientes_id_tenantId_key" ON "clientes"("id", "tenantId");

-- Troca a FK simples por composta (clienteId, tenantId).
ALTER TABLE "cliente_enderecos" DROP CONSTRAINT "cliente_enderecos_clienteId_fkey";
ALTER TABLE "cliente_enderecos"
  ADD CONSTRAINT "cliente_enderecos_clienteId_tenantId_fkey"
  FOREIGN KEY ("clienteId", "tenantId") REFERENCES "clientes"("id", "tenantId")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Garante no banco, além do serviço, no máximo um endereço padrão por cliente.
CREATE UNIQUE INDEX "cliente_enderecos_unico_padrao_idx"
  ON "cliente_enderecos"("tenantId", "clienteId")
  WHERE "padrao" = true;

-- Índice para a agenda de entregas do dia (RF-603).
CREATE INDEX "pedidos_tenantId_tipoEntrega_dataEntrega_idx"
  ON "pedidos"("tenantId", "tipoEntrega", "dataEntrega");
