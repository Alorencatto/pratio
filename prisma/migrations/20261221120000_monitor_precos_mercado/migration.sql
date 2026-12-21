-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "CodigoMercadoSalto" AS ENUM ('PAGUE_MENOS', 'SAO_VICENTE', 'TENDA');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "StatusColetaMercado" AS ENUM ('EM_ANDAMENTO', 'CONCLUIDA', 'FALHOU');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "StatusLigacaoInsumoMercado" AS ENUM ('PENDENTE', 'CONFIRMADO', 'NAO_VENDIDO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "mercados_fonte" (
    "id" TEXT NOT NULL,
    "codigo" "CodigoMercadoSalto" NOT NULL,
    "nome" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
    "cep" TEXT NOT NULL,
    "urlBase" TEXT NOT NULL,
    "ultimaColetaOkEm" TIMESTAMP(3),
    "ultimaFalhaEm" TIMESTAMP(3),
    "ultimoErro" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mercados_fonte_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "mercados_fonte_codigo_key" ON "mercados_fonte"("codigo");

CREATE TABLE IF NOT EXISTS "produtos_mercado" (
    "id" TEXT NOT NULL,
    "fonteId" TEXT NOT NULL,
    "codigoExterno" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeNormalizado" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "tamanhoTexto" TEXT,
    "quantidadeBase" DECIMAL(12,3),
    "unidadeBase" "UnidadeMedida",
    "comparavel" BOOLEAN NOT NULL DEFAULT false,
    "precoCentavos" INTEGER,
    "coletadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_mercado_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "produtos_mercado_fonteId_codigoExterno_key" ON "produtos_mercado"("fonteId", "codigoExterno");
CREATE INDEX IF NOT EXISTS "produtos_mercado_fonteId_nomeNormalizado_idx" ON "produtos_mercado"("fonteId", "nomeNormalizado");

CREATE TABLE IF NOT EXISTS "coletas_mercado" (
    "id" TEXT NOT NULL,
    "fonteId" TEXT NOT NULL,
    "status" "StatusColetaMercado" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "cursorIndice" INTEGER NOT NULL DEFAULT 0,
    "filaUrls" JSONB NOT NULL,
    "produtosLidos" INTEGER NOT NULL DEFAULT 0,
    "erro" TEXT,
    "iniciadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "concluidaEm" TIMESTAMP(3),

    CONSTRAINT "coletas_mercado_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "coletas_mercado_fonteId_iniciadaEm_idx" ON "coletas_mercado"("fonteId", "iniciadaEm");

CREATE TABLE IF NOT EXISTS "ofertas_mercado" (
    "id" TEXT NOT NULL,
    "coletaId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "precoCentavos" INTEGER NOT NULL,
    "precoPorUnidadeBaseCentavos" DECIMAL(14,6),
    "coletadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ofertas_mercado_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ofertas_mercado_coletaId_produtoId_key" ON "ofertas_mercado"("coletaId", "produtoId");
CREATE INDEX IF NOT EXISTS "ofertas_mercado_produtoId_coletadoEm_idx" ON "ofertas_mercado"("produtoId", "coletadoEm");

CREATE TABLE IF NOT EXISTS "ligacoes_insumo_mercado" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "fonteId" TEXT NOT NULL,
    "produtoId" TEXT,
    "status" "StatusLigacaoInsumoMercado" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ligacoes_insumo_mercado_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ligacoes_insumo_mercado_tenantId_insumoId_fonteId_key" ON "ligacoes_insumo_mercado"("tenantId", "insumoId", "fonteId");
CREATE INDEX IF NOT EXISTS "ligacoes_insumo_mercado_tenantId_status_idx" ON "ligacoes_insumo_mercado"("tenantId", "status");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "produtos_mercado" ADD CONSTRAINT "produtos_mercado_fonteId_fkey" FOREIGN KEY ("fonteId") REFERENCES "mercados_fonte"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "coletas_mercado" ADD CONSTRAINT "coletas_mercado_fonteId_fkey" FOREIGN KEY ("fonteId") REFERENCES "mercados_fonte"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ofertas_mercado" ADD CONSTRAINT "ofertas_mercado_coletaId_fkey" FOREIGN KEY ("coletaId") REFERENCES "coletas_mercado"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ofertas_mercado" ADD CONSTRAINT "ofertas_mercado_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos_mercado"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ligacoes_insumo_mercado" ADD CONSTRAINT "ligacoes_insumo_mercado_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ligacoes_insumo_mercado" ADD CONSTRAINT "ligacoes_insumo_mercado_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ligacoes_insumo_mercado" ADD CONSTRAINT "ligacoes_insumo_mercado_fonteId_fkey" FOREIGN KEY ("fonteId") REFERENCES "mercados_fonte"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ligacoes_insumo_mercado" ADD CONSTRAINT "ligacoes_insumo_mercado_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos_mercado"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
