BEGIN;

CREATE TYPE "StatusCompra" AS ENUM ('LANCADA', 'RECEBIDA', 'DIVERGENTE', 'CANCELADA');

ALTER TABLE "compras"
  ADD COLUMN "status" "StatusCompra" NOT NULL DEFAULT 'LANCADA',
  ADD COLUMN "totalRecebidoCentavos" INTEGER,
  ADD COLUMN "recebidoEm" TIMESTAMP(3),
  ADD COLUMN "recebidoPorUserId" TEXT;

ALTER TABLE "compra_itens"
  ADD COLUMN "unidadeBase" "UnidadeMedida",
  ADD COLUMN "quantidadeRecebida" DECIMAL(12,3),
  ADD COLUMN "precoRecebidoCentavos" INTEGER,
  ADD COLUMN "motivoDivergencia" TEXT,
  ADD COLUMN "validadeRecebida" DATE,
  ADD COLUMN "codigoLoteRecebido" TEXT;

UPDATE "compras"
SET "status" = 'RECEBIDA', "totalRecebidoCentavos" = "totalCentavos";

UPDATE "compra_itens"
SET "quantidadeRecebida" = "quantidade",
    "precoRecebidoCentavos" = "precoTotalCentavos",
    "validadeRecebida" = "validade",
    "codigoLoteRecebido" = "codigoLote";


UPDATE "compra_itens" AS item
SET "unidadeBase" = insumo."unidadeBase"
FROM "insumos" AS insumo
WHERE insumo."id" = item."insumoId" AND insumo."tenantId" = item."tenantId";

ALTER TABLE "compra_itens" ALTER COLUMN "unidadeBase" SET NOT NULL;

COMMIT;
