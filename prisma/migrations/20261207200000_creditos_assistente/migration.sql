-- AlterTable
ALTER TABLE "planos_saas" ADD COLUMN "limiteCreditosAssistenteMes" INTEGER;

-- CreateTable
CREATE TABLE "consumos_credito_assistente" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "vinculoId" TEXT NOT NULL,
    "mensagemId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "creditos" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consumos_credito_assistente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creditos_extra_assistente" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "mesReferencia" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "motivo" TEXT NOT NULL,
    "concedidoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creditos_extra_assistente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "consumo_credito_assistente_msg_key" ON "consumos_credito_assistente"("tenantId", "mensagemId");

-- CreateIndex
CREATE INDEX "consumo_credito_assistente_mes_idx" ON "consumos_credito_assistente"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "credito_extra_assistente_mes_idx" ON "creditos_extra_assistente"("tenantId", "mesReferencia");

-- Seed dos limites sugeridos da #180 (idempotente por codigo)
UPDATE "planos_saas" SET "limiteCreditosAssistenteMes" = 50 WHERE "codigo" = 'gratis' AND "limiteCreditosAssistenteMes" IS NULL;
UPDATE "planos_saas" SET "limiteCreditosAssistenteMes" = 300 WHERE "codigo" = 'essencial' AND "limiteCreditosAssistenteMes" IS NULL;
UPDATE "planos_saas" SET "limiteCreditosAssistenteMes" = 1500 WHERE "codigo" = 'pro' AND "limiteCreditosAssistenteMes" IS NULL;
