-- CreateEnum
CREATE TYPE "OrigemRascunhoCompra" AS ENUM ('PAINEL', 'ASSISTENTE');

-- CreateEnum
CREATE TYPE "StatusRascunhoCompra" AS ENUM ('ABERTO', 'PARCIAL', 'CONCLUIDO', 'EXPIRADO');

-- CreateTable
CREATE TABLE "apelidos_insumo" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "textoNormalizado" TEXT NOT NULL,
    "escopoFornecedor" TEXT NOT NULL DEFAULT '',
    "fornecedorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "apelidos_insumo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rascunhos_compra" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "origem" "OrigemRascunhoCompra" NOT NULL,
    "status" "StatusRascunhoCompra" NOT NULL DEFAULT 'ABERTO',
    "estabelecimento" TEXT,
    "dataNota" DATE,
    "fornecedorId" TEXT,
    "itens" JSONB NOT NULL,
    "compraId" TEXT,
    "criadoPorId" TEXT,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rascunhos_compra_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "apelidos_insumo_tenantId_insumoId_idx" ON "apelidos_insumo"("tenantId", "insumoId");

-- CreateIndex
CREATE UNIQUE INDEX "apelidos_insumo_tenantId_textoNormalizado_escopoFornecedor_key" ON "apelidos_insumo"("tenantId", "textoNormalizado", "escopoFornecedor");

-- CreateIndex
CREATE INDEX "rascunhos_compra_tenantId_status_expiraEm_idx" ON "rascunhos_compra"("tenantId", "status", "expiraEm");

-- AddForeignKey
ALTER TABLE "apelidos_insumo" ADD CONSTRAINT "apelidos_insumo_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apelidos_insumo" ADD CONSTRAINT "apelidos_insumo_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apelidos_insumo" ADD CONSTRAINT "apelidos_insumo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rascunhos_compra" ADD CONSTRAINT "rascunhos_compra_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rascunhos_compra" ADD CONSTRAINT "rascunhos_compra_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
