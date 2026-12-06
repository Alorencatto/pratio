-- CreateTable
CREATE TABLE "marcacoes_producao" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "produtoId" TEXT NOT NULL,
    "quantidadeProduzida" INTEGER NOT NULL DEFAULT 0,
    "atualizadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marcacoes_producao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "marcacoes_producao_tenantId_data_idx" ON "marcacoes_producao"("tenantId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "marcacoes_producao_tenantId_data_produtoId_key" ON "marcacoes_producao"("tenantId", "data", "produtoId");

-- AddForeignKey
ALTER TABLE "marcacoes_producao" ADD CONSTRAINT "marcacoes_producao_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marcacoes_producao" ADD CONSTRAINT "marcacoes_producao_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
