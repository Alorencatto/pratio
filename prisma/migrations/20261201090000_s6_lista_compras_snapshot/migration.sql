-- RF-504 / D49 / ADR 0014 e 0015: lista de compras versionada e congelada (snapshot).
-- Migration aditiva: nenhuma tabela ou coluna existente é removida ou reescrita. A única troca é a
-- chave estrangeira simples item -> lista por uma composta (listaId, tenantId), que impede ligar
-- um item a uma lista de outro tenant.

-- Lista: critérios e pedidos considerados, congelados na geração.
ALTER TABLE "listas_compras"
  ADD COLUMN "incluirPendentes" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "versao" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "pedidosSnapshot" JSONB NOT NULL DEFAULT '[]';

-- Item: embalagem e textos congelados. Colunas novas entram anuláveis, recebem o valor dos dados
-- que já existirem e só então viram NOT NULL (sem inventar valores).
ALTER TABLE "lista_compras_itens"
  ADD COLUMN "embalagemQtdeSnapshot" DECIMAL(12,3),
  ADD COLUMN "embalagemPrecoCentavosSnapshot" INTEGER,
  ADD COLUMN "nomeSnapshot" TEXT,
  ADD COLUMN "categoriaSnapshot" TEXT,
  ADD COLUMN "fornecedorSnapshot" TEXT;

UPDATE "lista_compras_itens" AS item
SET "embalagemQtdeSnapshot" = insumo."embalagemQtde",
    "embalagemPrecoCentavosSnapshot" = insumo."embalagemPrecoCentavos",
    "nomeSnapshot" = insumo."nome"
FROM "insumos" AS insumo
WHERE insumo."id" = item."insumoId";

ALTER TABLE "lista_compras_itens"
  ALTER COLUMN "embalagemQtdeSnapshot" SET NOT NULL,
  ALTER COLUMN "embalagemPrecoCentavosSnapshot" SET NOT NULL,
  ALTER COLUMN "nomeSnapshot" SET NOT NULL;

-- Várias versões por período: o único inclui `versao`, então nunca impede uma nova versão.
CREATE UNIQUE INDEX "listas_compras_tenantId_periodoDe_periodoAte_incluirPendent_key"
  ON "listas_compras"("tenantId", "periodoDe", "periodoAte", "incluirPendentes", "versao");

-- Chave composta usada pela chave estrangeira do item.
CREATE UNIQUE INDEX "listas_compras_id_tenantId_key" ON "listas_compras"("id", "tenantId");

CREATE INDEX "lista_compras_itens_tenantId_listaId_idx" ON "lista_compras_itens"("tenantId", "listaId");

-- Item e lista sempre do mesmo tenant.
ALTER TABLE "lista_compras_itens" DROP CONSTRAINT "lista_compras_itens_listaId_fkey";
ALTER TABLE "lista_compras_itens"
  ADD CONSTRAINT "lista_compras_itens_listaId_tenantId_fkey"
  FOREIGN KEY ("listaId", "tenantId") REFERENCES "listas_compras"("id", "tenantId")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Limites também protegidos no banco, além dos schemas e serviços.
ALTER TABLE "listas_compras" ADD CONSTRAINT "listas_compras_valores_chk"
  CHECK ("periodoDe" <= "periodoAte" AND "versao" >= 1 AND "custoEstimadoCentavos" >= 0);

ALTER TABLE "lista_compras_itens" ADD CONSTRAINT "lista_compras_itens_valores_chk"
  CHECK ("qtdeNecessaria" >= 0 AND "qtdeEmEstoque" >= 0 AND "qtdeComprar" >= 0
    AND "embalagemQtdeSnapshot" > 0 AND "embalagemPrecoCentavosSnapshot" >= 0
    AND "embalagensComprar" >= 0 AND "custoEstimadoCentavos" >= 0);
