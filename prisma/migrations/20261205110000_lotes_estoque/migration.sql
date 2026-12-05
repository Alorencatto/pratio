BEGIN;

-- AlterTable
ALTER TABLE "insumos" ADD COLUMN     "exigeValidade" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "produtos" ADD COLUMN     "exigeValidade" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "movimentacoes_estoque" ADD COLUMN     "loteId" TEXT;

-- AlterTable
ALTER TABLE "compra_itens" ADD COLUMN     "codigoLote" TEXT,
ADD COLUMN     "validade" DATE;

-- CreateTable
CREATE TABLE "lotes_estoque" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipoItem" "TipoItemEstoque" NOT NULL,
    "insumoId" TEXT,
    "produtoId" TEXT,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "validade" DATE,
    "codigo" TEXT NOT NULL,
    "compraItemId" TEXT,
    "ordemProducaoId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lotes_estoque_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lotes_estoque_tenantId_insumoId_validade_idx" ON "lotes_estoque"("tenantId", "insumoId", "validade");

-- CreateIndex
CREATE INDEX "lotes_estoque_tenantId_produtoId_validade_idx" ON "lotes_estoque"("tenantId", "produtoId", "validade");

-- CreateIndex
CREATE INDEX "lotes_estoque_tenantId_validade_idx" ON "lotes_estoque"("tenantId", "validade");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_tenantId_loteId_idx" ON "movimentacoes_estoque"("tenantId", "loteId");

-- AddForeignKey
ALTER TABLE "lotes_estoque" ADD CONSTRAINT "lotes_estoque_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes_estoque" ADD CONSTRAINT "lotes_estoque_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes_estoque" ADD CONSTRAINT "lotes_estoque_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes_estoque" ADD CONSTRAINT "lotes_estoque_compraItemId_fkey" FOREIGN KEY ("compraItemId") REFERENCES "compra_itens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes_estoque"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "lotes_estoque" ADD CONSTRAINT "lotes_estoque_item_quantidade_check" CHECK (
  "quantidade" >= 0 AND (
    ("tipoItem" = 'INSUMO' AND "insumoId" IS NOT NULL AND "produtoId" IS NULL) OR
    ("tipoItem" = 'PRODUTO' AND "produtoId" IS NOT NULL AND "insumoId" IS NULL AND "quantidade" = trunc("quantidade"))
  )
);

INSERT INTO "lotes_estoque" ("id", "tenantId", "tipoItem", "insumoId", "quantidade", "codigo")
SELECT 'legado-insumo-' || "id", "tenantId", 'INSUMO', "insumoId", "qtdeAtual", 'LEGADO-' || "id"
FROM "estoque_insumos" WHERE "qtdeAtual" > 0;

INSERT INTO "lotes_estoque" ("id", "tenantId", "tipoItem", "produtoId", "quantidade", "codigo")
SELECT 'legado-produto-' || "id", "tenantId", 'PRODUTO', "produtoId", "qtdeAtual", 'LEGADO-' || "id"
FROM "estoque_produtos" WHERE "qtdeAtual" > 0;

COMMIT;
