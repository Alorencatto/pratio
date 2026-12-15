-- CreateTable
CREATE TABLE "rendimentos_registrados" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receitaId" TEXT NOT NULL,
    "ordemProducaoId" TEXT,
    "data" DATE NOT NULL,
    "qtdeEsperada" DECIMAL(12,3) NOT NULL,
    "qtdeReal" DECIMAL(12,3) NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rendimentos_registrados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rendimentos_registrados_tenantId_receitaId_createdAt_idx" ON "rendimentos_registrados"("tenantId", "receitaId", "createdAt");

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rendimentos_registrados" ADD CONSTRAINT "rendimentos_registrados_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
