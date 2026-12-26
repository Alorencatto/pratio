CREATE TABLE "usos_tokens_ia" (
    "id" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "etapa" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "tokensEntrada" INTEGER NOT NULL DEFAULT 0,
    "tokensSaida" INTEGER NOT NULL DEFAULT 0,
    "tokensTotal" INTEGER NOT NULL DEFAULT 0,
    "custoCentavos" INTEGER NOT NULL DEFAULT 0,
    "latenciaMs" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usos_tokens_ia_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "usos_tokens_ia_origem_criadoEm_idx" ON "usos_tokens_ia"("origem", "criadoEm");
CREATE INDEX "usos_tokens_ia_execucaoId_idx" ON "usos_tokens_ia"("execucaoId");
CREATE INDEX "usos_tokens_ia_modelo_criadoEm_idx" ON "usos_tokens_ia"("modelo", "criadoEm");
