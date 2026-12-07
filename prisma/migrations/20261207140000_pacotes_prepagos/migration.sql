-- CreateEnum
CREATE TYPE "StatusPacoteCliente" AS ENUM ('ATIVO', 'ESGOTADO', 'VENCIDO', 'CANCELADO');

-- AlterTable
ALTER TABLE "pedidos" ADD COLUMN "pagoComPacoteCentavos" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
CREATE UNIQUE INDEX "pedido_itens_id_tenantId_key" ON "pedido_itens"("id", "tenantId");

-- CreateTable
CREATE TABLE "modelos_pacote" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "quantidadeUnidades" INTEGER NOT NULL,
    "precoCentavos" INTEGER NOT NULL,
    "validadeDias" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modelos_pacote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelos_pacote_produtos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "modeloPacoteId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,

    CONSTRAINT "modelos_pacote_produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelos_pacote_categorias" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "modeloPacoteId" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,

    CONSTRAINT "modelos_pacote_categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pacotes_cliente" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "modeloPacoteId" TEXT,
    "nomeSnapshot" TEXT NOT NULL,
    "quantidadeUnidades" INTEGER NOT NULL,
    "precoCentavos" INTEGER NOT NULL,
    "produtoIdsElegiveis" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "categoriaIdsElegiveis" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "compradoEm" DATE NOT NULL,
    "venceEm" DATE,
    "status" "StatusPacoteCliente" NOT NULL DEFAULT 'ATIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pacotes_cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagamentos_pacote" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pacoteClienteId" TEXT NOT NULL,
    "metodo" "MetodoPagamento" NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "status" "StatusPagamento" NOT NULL DEFAULT 'CONFIRMADO',
    "pagoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "registradoPorId" TEXT,
    "estornadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagamentos_pacote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consumos_pacote" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pacoteClienteId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "pedidoItemId" TEXT NOT NULL,
    "unidades" INTEGER NOT NULL,
    "valorApropriadoCentavos" INTEGER NOT NULL,
    "estornadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consumos_pacote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "modelos_pacote_id_tenantId_key" ON "modelos_pacote"("id", "tenantId");
CREATE INDEX "modelos_pacote_tenantId_ativo_idx" ON "modelos_pacote"("tenantId", "ativo");

CREATE UNIQUE INDEX "modelos_pacote_produtos_modeloPacoteId_produtoId_key" ON "modelos_pacote_produtos"("modeloPacoteId", "produtoId");
CREATE INDEX "modelos_pacote_produtos_tenantId_modeloPacoteId_idx" ON "modelos_pacote_produtos"("tenantId", "modeloPacoteId");

CREATE UNIQUE INDEX "modelos_pacote_categorias_modeloPacoteId_categoriaId_key" ON "modelos_pacote_categorias"("modeloPacoteId", "categoriaId");
CREATE INDEX "modelos_pacote_categorias_tenantId_modeloPacoteId_idx" ON "modelos_pacote_categorias"("tenantId", "modeloPacoteId");

CREATE UNIQUE INDEX "pacotes_cliente_id_tenantId_key" ON "pacotes_cliente"("id", "tenantId");
CREATE INDEX "pacotes_cliente_tenantId_clienteId_status_idx" ON "pacotes_cliente"("tenantId", "clienteId", "status");
CREATE INDEX "pacotes_cliente_tenantId_venceEm_idx" ON "pacotes_cliente"("tenantId", "venceEm");

CREATE INDEX "pagamentos_pacote_tenantId_pacoteClienteId_idx" ON "pagamentos_pacote"("tenantId", "pacoteClienteId");
CREATE INDEX "pagamentos_pacote_tenantId_pagoEm_idx" ON "pagamentos_pacote"("tenantId", "pagoEm");

CREATE INDEX "consumos_pacote_tenantId_pacoteClienteId_idx" ON "consumos_pacote"("tenantId", "pacoteClienteId");
CREATE INDEX "consumos_pacote_tenantId_pedidoId_idx" ON "consumos_pacote"("tenantId", "pedidoId");

-- AddForeignKey
ALTER TABLE "modelos_pacote" ADD CONSTRAINT "modelos_pacote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "modelos_pacote_produtos" ADD CONSTRAINT "modelos_pacote_produtos_modeloPacoteId_tenantId_fkey" FOREIGN KEY ("modeloPacoteId", "tenantId") REFERENCES "modelos_pacote"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "modelos_pacote_produtos" ADD CONSTRAINT "modelos_pacote_produtos_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "modelos_pacote_produtos" ADD CONSTRAINT "modelos_pacote_produtos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "modelos_pacote_categorias" ADD CONSTRAINT "modelos_pacote_categorias_modeloPacoteId_tenantId_fkey" FOREIGN KEY ("modeloPacoteId", "tenantId") REFERENCES "modelos_pacote"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "modelos_pacote_categorias" ADD CONSTRAINT "modelos_pacote_categorias_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "categorias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "modelos_pacote_categorias" ADD CONSTRAINT "modelos_pacote_categorias_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pacotes_cliente" ADD CONSTRAINT "pacotes_cliente_clienteId_tenantId_fkey" FOREIGN KEY ("clienteId", "tenantId") REFERENCES "clientes"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_cliente" ADD CONSTRAINT "pacotes_cliente_modeloPacoteId_tenantId_fkey" FOREIGN KEY ("modeloPacoteId", "tenantId") REFERENCES "modelos_pacote"("id", "tenantId") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "pacotes_cliente" ADD CONSTRAINT "pacotes_cliente_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "pagamentos_pacote" ADD CONSTRAINT "pagamentos_pacote_pacoteClienteId_tenantId_fkey" FOREIGN KEY ("pacoteClienteId", "tenantId") REFERENCES "pacotes_cliente"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pagamentos_pacote" ADD CONSTRAINT "pagamentos_pacote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "consumos_pacote" ADD CONSTRAINT "consumos_pacote_pacoteClienteId_tenantId_fkey" FOREIGN KEY ("pacoteClienteId", "tenantId") REFERENCES "pacotes_cliente"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consumos_pacote" ADD CONSTRAINT "consumos_pacote_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consumos_pacote" ADD CONSTRAINT "consumos_pacote_pedidoItemId_tenantId_fkey" FOREIGN KEY ("pedidoItemId", "tenantId") REFERENCES "pedido_itens"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consumos_pacote" ADD CONSTRAINT "consumos_pacote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
