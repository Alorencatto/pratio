-- CreateEnum
CREATE TYPE "UnidadeNutriente" AS ENUM ('KCAL', 'G', 'MG', 'UG');

-- CreateEnum
CREATE TYPE "EstadoValorNutricional" AS ENUM ('CONHECIDO', 'TRACO', 'DESCONHECIDO');

-- CreateEnum
CREATE TYPE "OrigemValorNutricional" AS ENUM ('REFERENCIA', 'OVERRIDE', 'LEGADO');

-- AlterTable
ALTER TABLE "alimentos_referencia" ADD COLUMN     "fonteNutricionalId" TEXT;

ALTER TABLE "alimentos_referencia"
  ALTER COLUMN "calorias" DROP NOT NULL,
  ALTER COLUMN "proteinas" DROP NOT NULL,
  ALTER COLUMN "carboidratos" DROP NOT NULL,
  ALTER COLUMN "gorduras" DROP NOT NULL,
  ALTER COLUMN "fibras" DROP NOT NULL;

-- CreateTable
CREATE TABLE "fontes_nutricionais" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "versao" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "checksum" TEXT NOT NULL,
    "termosVerificados" BOOLEAN NOT NULL DEFAULT false,
    "termosVerificadosEm" TIMESTAMP(3),
    "atribuicao" TEXT NOT NULL,
    "importadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fontes_nutricionais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrientes" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "unidade" "UnidadeNutriente" NOT NULL,
    "grupo" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "obrigatorioRotulo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "nutrientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alimentos_referencia_nutrientes" (
    "id" TEXT NOT NULL,
    "alimentoReferenciaId" TEXT NOT NULL,
    "nutrienteId" TEXT NOT NULL,
    "valor" DECIMAL(14,6),
    "estado" "EstadoValorNutricional" NOT NULL,
    "unidade" "UnidadeNutriente" NOT NULL,
    "origem" "OrigemValorNutricional" NOT NULL DEFAULT 'REFERENCIA',
    "marcadorFonte" TEXT,

    CONSTRAINT "alimentos_referencia_nutrientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insumos_nutrientes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "nutrienteId" TEXT NOT NULL,
    "valor" DECIMAL(14,6),
    "estado" "EstadoValorNutricional" NOT NULL,
    "unidade" "UnidadeNutriente" NOT NULL,
    "origem" "OrigemValorNutricional" NOT NULL,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insumos_nutrientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fontes_nutricionais_codigo_versao_key" ON "fontes_nutricionais"("codigo", "versao");

-- CreateIndex
CREATE UNIQUE INDEX "nutrientes_chave_key" ON "nutrientes"("chave");

-- CreateIndex
CREATE UNIQUE INDEX "alimentos_referencia_nutrientes_alimentoReferenciaId_nutrie_key" ON "alimentos_referencia_nutrientes"("alimentoReferenciaId", "nutrienteId");

-- CreateIndex
CREATE INDEX "insumos_nutrientes_tenantId_insumoId_idx" ON "insumos_nutrientes"("tenantId", "insumoId");

-- CreateIndex
CREATE UNIQUE INDEX "insumos_nutrientes_tenantId_insumoId_nutrienteId_key" ON "insumos_nutrientes"("tenantId", "insumoId", "nutrienteId");

-- CreateIndex
CREATE INDEX "alimentos_referencia_fonteNutricionalId_idx" ON "alimentos_referencia"("fonteNutricionalId");

DROP INDEX "alimentos_referencia_fonte_codigoFonte_key";
CREATE UNIQUE INDEX "alimentos_referencia_fonteNutricionalId_codigoFonte_key" ON "alimentos_referencia"("fonteNutricionalId", "codigoFonte");
CREATE INDEX "alimentos_referencia_fonte_codigoFonte_idx" ON "alimentos_referencia"("fonte", "codigoFonte");

-- Seed mínimo para compatibilidade com as colunas nutricionais existentes.
-- Valores legados não nulos viram CONHECIDO/LEGADO na camada de referência;
-- sodioMg nulo permanece DESCONHECIDO e nunca é convertido em zero.
INSERT INTO "nutrientes" ("id", "chave", "nome", "unidade", "grupo", "ordem", "obrigatorioRotulo")
VALUES
  ('nutriente-calorias', 'calorias', 'Calorias', 'KCAL', 'MACROS', 1, true),
  ('nutriente-proteinas', 'proteinas', 'Proteínas', 'G', 'MACROS', 2, true),
  ('nutriente-carboidratos', 'carboidratos', 'Carboidratos', 'G', 'MACROS', 3, true),
  ('nutriente-gorduras', 'gorduras', 'Gorduras totais', 'G', 'MACROS', 4, true),
  ('nutriente-fibras', 'fibras', 'Fibras alimentares', 'G', 'MACROS', 5, true),
  ('nutriente-sodio', 'sodio', 'Sódio', 'MG', 'MINERAIS', 6, true)
ON CONFLICT ("chave") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT md5(ar."id" || ':calorias'), ar."id", 'nutriente-calorias', ar."calorias", 'CONHECIDO', 'KCAL', 'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT md5(ar."id" || ':proteinas'), ar."id", 'nutriente-proteinas', ar."proteinas", 'CONHECIDO', 'G', 'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT md5(ar."id" || ':carboidratos'), ar."id", 'nutriente-carboidratos', ar."carboidratos", 'CONHECIDO', 'G', 'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT md5(ar."id" || ':gorduras'), ar."id", 'nutriente-gorduras', ar."gorduras", 'CONHECIDO', 'G', 'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT md5(ar."id" || ':fibras'), ar."id", 'nutriente-fibras', ar."fibras", 'CONHECIDO', 'G', 'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

INSERT INTO "alimentos_referencia_nutrientes"
  ("id", "alimentoReferenciaId", "nutrienteId", "valor", "estado", "unidade", "origem")
SELECT
  md5(ar."id" || ':sodio'),
  ar."id",
  'nutriente-sodio',
  ar."sodioMg",
  CASE WHEN ar."sodioMg" IS NULL THEN 'DESCONHECIDO'::"EstadoValorNutricional" ELSE 'CONHECIDO'::"EstadoValorNutricional" END,
  'MG',
  'LEGADO'
FROM "alimentos_referencia" ar
ON CONFLICT ("alimentoReferenciaId", "nutrienteId") DO NOTHING;

-- AddForeignKey
ALTER TABLE "alimentos_referencia" ADD CONSTRAINT "alimentos_referencia_fonteNutricionalId_fkey" FOREIGN KEY ("fonteNutricionalId") REFERENCES "fontes_nutricionais"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alimentos_referencia_nutrientes" ADD CONSTRAINT "alimentos_referencia_nutrientes_alimentoReferenciaId_fkey" FOREIGN KEY ("alimentoReferenciaId") REFERENCES "alimentos_referencia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alimentos_referencia_nutrientes" ADD CONSTRAINT "alimentos_referencia_nutrientes_nutrienteId_fkey" FOREIGN KEY ("nutrienteId") REFERENCES "nutrientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos_nutrientes" ADD CONSTRAINT "insumos_nutrientes_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos_nutrientes" ADD CONSTRAINT "insumos_nutrientes_nutrienteId_fkey" FOREIGN KEY ("nutrienteId") REFERENCES "nutrientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos_nutrientes" ADD CONSTRAINT "insumos_nutrientes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
