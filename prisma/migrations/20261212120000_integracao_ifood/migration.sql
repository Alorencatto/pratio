-- AlterEnum
ALTER TYPE "CanalPedido" ADD VALUE 'IFOOD';
ALTER TYPE "OrigemCliente" ADD VALUE 'IFOOD';

-- CreateEnum
CREATE TYPE "StatusConexaoCanal" AS ENUM ('ATIVA', 'PAUSADA', 'REVOGADA');
CREATE TYPE "TipoTaxaCanal" AS ENUM ('COMISSAO', 'TAXA_PAGAMENTO', 'TAXA_ENTREGA', 'CUPOM_LOJA', 'CUPOM_CANAL', 'OUTRA');
CREATE TYPE "OrigemTaxaCanal" AS ENUM ('PEDIDO', 'FINANCIAL');

-- AlterTable Pedido
ALTER TABLE "pedidos" ADD COLUMN "idExterno" TEXT;
ALTER TABLE "pedidos" ADD COLUMN "taxasCanalCentavos" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "pedidos" ADD COLUMN "itensExternosPendentes" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "pedidos" ADD COLUMN "nomeClienteExterno" TEXT;

CREATE UNIQUE INDEX "pedidos_tenantId_canal_idExterno_key" ON "pedidos"("tenantId", "canal", "idExterno");

-- CreateTable CredencialPlataforma
CREATE TABLE "credenciais_plataforma" (
    "id" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "tokenCifrado" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3),
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credenciais_plataforma_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "credenciais_plataforma_provedor_key" ON "credenciais_plataforma"("provedor");

-- CreateTable ConexaoCanalVenda
CREATE TABLE "conexoes_canal_venda" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "canal" "CanalPedido" NOT NULL,
    "merchantIdExterno" TEXT NOT NULL,
    "nomeLoja" TEXT,
    "status" "StatusConexaoCanal" NOT NULL DEFAULT 'ATIVA',
    "vinculadaPorId" TEXT,
    "vinculadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revogadaEm" TIMESTAMP(3),
    "ultimoEventoEm" TIMESTAMP(3),

    CONSTRAINT "conexoes_canal_venda_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "conexoes_canal_venda_canal_merchantIdExterno_key" ON "conexoes_canal_venda"("canal", "merchantIdExterno");
CREATE INDEX "conexoes_canal_venda_tenantId_canal_idx" ON "conexoes_canal_venda"("tenantId", "canal");

ALTER TABLE "conexoes_canal_venda" ADD CONSTRAINT "conexoes_canal_venda_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable PedidoExterno
CREATE TABLE "pedidos_externos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "canal" "CanalPedido" NOT NULL,
    "idExterno" TEXT NOT NULL,
    "pedidoId" TEXT,
    "payload" JSONB NOT NULL,
    "recebidoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedidos_externos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pedidos_externos_pedidoId_key" ON "pedidos_externos"("pedidoId");
CREATE UNIQUE INDEX "pedidos_externos_tenantId_canal_idExterno_key" ON "pedidos_externos"("tenantId", "canal", "idExterno");

ALTER TABLE "pedidos_externos" ADD CONSTRAINT "pedidos_externos_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "pedidos_externos" ADD CONSTRAINT "pedidos_externos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable MapeamentoItemExterno
CREATE TABLE "mapeamentos_item_externo" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "canal" "CanalPedido" NOT NULL,
    "idItemExterno" TEXT NOT NULL,
    "nomeExterno" TEXT NOT NULL,
    "produtoId" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mapeamentos_item_externo_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mapeamentos_item_externo_tenantId_canal_idItemExterno_key" ON "mapeamentos_item_externo"("tenantId", "canal", "idItemExterno");

ALTER TABLE "mapeamentos_item_externo" ADD CONSTRAINT "mapeamentos_item_externo_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "mapeamentos_item_externo" ADD CONSTRAINT "mapeamentos_item_externo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable PedidoTaxaCanal
CREATE TABLE "pedido_taxas_canal" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "tipo" "TipoTaxaCanal" NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "bancadoPor" TEXT,
    "descricao" TEXT,
    "origem" "OrigemTaxaCanal" NOT NULL DEFAULT 'PEDIDO',

    CONSTRAINT "pedido_taxas_canal_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pedido_taxas_canal_tenantId_pedidoId_idx" ON "pedido_taxas_canal"("tenantId", "pedidoId");

ALTER TABLE "pedido_taxas_canal" ADD CONSTRAINT "pedido_taxas_canal_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pedido_taxas_canal" ADD CONSTRAINT "pedido_taxas_canal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
