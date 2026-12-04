-- CreateEnum
CREATE TYPE "CanalAssistente" AS ENUM ('TELEGRAM', 'WHATSAPP');

-- CreateTable
CREATE TABLE "codigos_vinculo" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "codigos_vinculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vinculos_canal" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "canal" "CanalAssistente" NOT NULL,
    "usuarioCanal" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "resumoDiarioAtivo" BOOLEAN NOT NULL DEFAULT false,
    "revogadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vinculos_canal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "codigos_vinculo_codigoHash_key" ON "codigos_vinculo"("codigoHash");

-- CreateIndex
CREATE INDEX "codigos_vinculo_tenantId_userId_idx" ON "codigos_vinculo"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "vinculos_canal_tenantId_userId_idx" ON "vinculos_canal"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "vinculos_canal_canal_resumoDiarioAtivo_revogadoEm_idx" ON "vinculos_canal"("canal", "resumoDiarioAtivo", "revogadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "vinculos_canal_canal_usuarioCanal_key" ON "vinculos_canal"("canal", "usuarioCanal");

-- AddForeignKey
ALTER TABLE "codigos_vinculo" ADD CONSTRAINT "codigos_vinculo_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vinculos_canal" ADD CONSTRAINT "vinculos_canal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
