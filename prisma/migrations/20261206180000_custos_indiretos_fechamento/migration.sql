-- RF-207/906 (#165): custos indiretos com histórico e snapshot direto×indireto.

CREATE TYPE "CategoriaCustoIndireto" AS ENUM (
  'ENERGIA',
  'AGUA',
  'GAS',
  'ALUGUEL',
  'INTERNET',
  'TELEFONE',
  'MANUTENCAO',
  'MAO_DE_OBRA_INDIRETA',
  'OUTRO'
);

ALTER TABLE "produtos" ADD COLUMN "custoDiretoCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0;
UPDATE "produtos"
SET "custoDiretoCentavos" = "custoIngredientesCentavos" + "custoEmbalagemCentavos" + "custoMaoDeObraCentavos";

ALTER TABLE "pedidos" ADD COLUMN "custoDiretoCentavos" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "pedidos" ADD COLUMN "custoIndiretoCentavos" INTEGER NOT NULL DEFAULT 0;
UPDATE "pedidos" SET "custoDiretoCentavos" = "custoTotalCentavos", "custoIndiretoCentavos" = 0;

ALTER TABLE "pedido_itens" ADD COLUMN "custoDiretoUnitarioCentavos" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "pedido_itens" ADD COLUMN "custoIndiretoUnitarioCentavos" INTEGER NOT NULL DEFAULT 0;
UPDATE "pedido_itens" SET "custoDiretoUnitarioCentavos" = "custoUnitarioCentavos", "custoIndiretoUnitarioCentavos" = 0;

ALTER TABLE "custos_indiretos" ADD COLUMN "categoria" "CategoriaCustoIndireto" NOT NULL DEFAULT 'OUTRO';
ALTER TABLE "custos_indiretos" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "custos_indiretos" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "custos_indiretos" SET "categoria" = CASE "tipo"::text
  WHEN 'ENERGIA_GAS' THEN 'ENERGIA'::"CategoriaCustoIndireto"
  WHEN 'MAO_DE_OBRA' THEN 'MAO_DE_OBRA_INDIRETA'::"CategoriaCustoIndireto"
  WHEN 'FIXO' THEN 'OUTRO'::"CategoriaCustoIndireto"
  ELSE 'OUTRO'::"CategoriaCustoIndireto"
END;

CREATE TABLE "custo_indireto_valores" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "custoIndiretoId" TEXT NOT NULL,
  "valorMensalCentavos" INTEGER NOT NULL,
  "vigenteDesde" DATE NOT NULL,
  "vigenteAte" DATE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "custo_indireto_valores_pkey" PRIMARY KEY ("id")
);

INSERT INTO "custo_indireto_valores" ("id", "tenantId", "custoIndiretoId", "valorMensalCentavos", "vigenteDesde", "vigenteAte", "createdAt")
SELECT
  'mig_' || "id",
  "tenantId",
  "id",
  "valorMensalCentavos",
  date_trunc('month', CURRENT_DATE)::date,
  NULL,
  CURRENT_TIMESTAMP
FROM "custos_indiretos";

ALTER TABLE "custos_indiretos" DROP COLUMN "tipo";
ALTER TABLE "custos_indiretos" DROP COLUMN "valorMensalCentavos";

DROP TYPE "TipoCustoIndireto";

CREATE UNIQUE INDEX "custo_indireto_valores_tenantId_custoIndiretoId_vigenteDesde_key"
  ON "custo_indireto_valores"("tenantId", "custoIndiretoId", "vigenteDesde");
CREATE INDEX "custo_indireto_valores_tenantId_custoIndiretoId_vigenteDesde_idx"
  ON "custo_indireto_valores"("tenantId", "custoIndiretoId", "vigenteDesde");
CREATE INDEX "custos_indiretos_tenantId_categoria_idx" ON "custos_indiretos"("tenantId", "categoria");

ALTER TABLE "custo_indireto_valores"
  ADD CONSTRAINT "custo_indireto_valores_custoIndiretoId_fkey"
  FOREIGN KEY ("custoIndiretoId") REFERENCES "custos_indiretos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "custo_indireto_valores"
  ADD CONSTRAINT "custo_indireto_valores_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
