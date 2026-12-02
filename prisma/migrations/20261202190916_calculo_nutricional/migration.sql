-- CreateEnum
CREATE TYPE "EstadoCalculoNutricional" AS ENUM ('COMPLETO', 'INCOMPLETO', 'DESATUALIZADO');

-- AlterTable
ALTER TABLE "produtos" ADD COLUMN     "medidaCaseira" TEXT,
ADD COLUMN     "porcaoQuantidade" DECIMAL(12,3),
ADD COLUMN     "porcaoUnidade" "UnidadeMedida",
ADD COLUMN     "porcoesPorEmbalagem" DECIMAL(12,3);

-- CreateTable
CREATE TABLE "calculos_nutricionais" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receitaId" TEXT,
    "produtoId" TEXT,
    "estado" "EstadoCalculoNutricional" NOT NULL,
    "quantidadeFinal" DECIMAL(14,6),
    "unidadeFinal" "UnidadeMedida",
    "porcoes" DECIMAL(14,6),
    "hashEntrada" TEXT NOT NULL,
    "faltantes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "calculadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calculos_nutricionais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calculos_nutricionais_nutrientes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "calculoId" TEXT NOT NULL,
    "nutrienteId" TEXT NOT NULL,
    "valorPorPorcao" DECIMAL(14,6),
    "valorPor100" DECIMAL(14,6),
    "estado" "EstadoValorNutricional" NOT NULL,
    "unidade" "UnidadeNutriente" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calculos_nutricionais_nutrientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "calculos_nutricionais_receitaId_key" ON "calculos_nutricionais"("receitaId");

-- CreateIndex
CREATE UNIQUE INDEX "calculos_nutricionais_produtoId_key" ON "calculos_nutricionais"("produtoId");

-- CreateIndex
CREATE INDEX "calculos_nutricionais_tenantId_estado_idx" ON "calculos_nutricionais"("tenantId", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "calculos_nutricionais_tenantId_receitaId_key" ON "calculos_nutricionais"("tenantId", "receitaId");

-- CreateIndex
CREATE UNIQUE INDEX "calculos_nutricionais_tenantId_produtoId_key" ON "calculos_nutricionais"("tenantId", "produtoId");

-- CreateIndex
CREATE INDEX "calculos_nutricionais_nutrientes_tenantId_calculoId_idx" ON "calculos_nutricionais_nutrientes"("tenantId", "calculoId");

-- CreateIndex
CREATE UNIQUE INDEX "calculos_nutricionais_nutrientes_calculoId_nutrienteId_key" ON "calculos_nutricionais_nutrientes"("calculoId", "nutrienteId");

-- AddForeignKey
ALTER TABLE "calculos_nutricionais" ADD CONSTRAINT "calculos_nutricionais_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calculos_nutricionais" ADD CONSTRAINT "calculos_nutricionais_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calculos_nutricionais" ADD CONSTRAINT "calculos_nutricionais_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calculos_nutricionais_nutrientes" ADD CONSTRAINT "calculos_nutricionais_nutrientes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calculos_nutricionais_nutrientes" ADD CONSTRAINT "calculos_nutricionais_nutrientes_calculoId_fkey" FOREIGN KEY ("calculoId") REFERENCES "calculos_nutricionais"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calculos_nutricionais_nutrientes" ADD CONSTRAINT "calculos_nutricionais_nutrientes_nutrienteId_fkey" FOREIGN KEY ("nutrienteId") REFERENCES "nutrientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

