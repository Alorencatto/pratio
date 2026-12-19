-- AlterTable
ALTER TABLE "config_financeira" ADD COLUMN "janelaRendimentoLotes" INTEGER NOT NULL DEFAULT 5;
ALTER TABLE "config_financeira" ADD COLUMN "limiteAlertaRendimentoPercent" DECIMAL(5,2) NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "rendimentos_registrados" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receitaId" TEXT NOT NULL,
    "ordemProducaoId" TEXT,
    "data" DATE NOT NULL,
    "qtdeEsperada" DECIMAL(12,3) NOT NULL,
    "qtdeReal" DECIMAL(12,3) NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rendimentos_registrados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receita_versoes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receitaId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "motivo" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receita_versoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rendimentos_registrados_tenantId_receitaId_createdAt_idx" ON "rendimentos_registrados"("tenantId", "receitaId", "createdAt");

-- CreateIndex
CREATE INDEX "rendimentos_registrados_tenantId_data_idx" ON "rendimentos_registrados"("tenantId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "receita_versoes_receitaId_numero_key" ON "receita_versoes"("receitaId", "numero");

-- CreateIndex
CREATE INDEX "receita_versoes_tenantId_receitaId_createdAt_idx" ON "receita_versoes"("tenantId", "receitaId", "createdAt");

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "ordens_producao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
