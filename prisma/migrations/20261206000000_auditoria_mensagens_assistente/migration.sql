CREATE TABLE "mensagens_assistente" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "vinculoId" TEXT NOT NULL,
    "canal" "CanalAssistente" NOT NULL,
    "chatId" TEXT NOT NULL,
    "mensagemId" TEXT NOT NULL,
    "interacaoId" TEXT NOT NULL,
    "direcao" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "texto" TEXT,
    "ocorreuEm" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "mensagens_assistente_identidade_key"
    ON "mensagens_assistente"("tenantId", "canal", "chatId", "direcao", "mensagemId");
CREATE INDEX "mensagens_assistente_tenantId_ocorreuEm_idx"
    ON "mensagens_assistente"("tenantId", "ocorreuEm");
CREATE INDEX "mensagens_assistente_tenantId_vinculoId_interacaoId_idx"
    ON "mensagens_assistente"("tenantId", "vinculoId", "interacaoId");

CREATE TABLE "chamadas_modelo_assistente" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "vinculoId" TEXT NOT NULL,
    "interacaoId" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "chamadaId" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "tokensEntrada" INTEGER,
    "tokensSaida" INTEGER,
    "tokensTotal" INTEGER,
    "latenciaMs" INTEGER,
    "moeda" TEXT,
    "custoEmMicrounidades" BIGINT,
    "origemCusto" TEXT NOT NULL,
    "ocorreuEm" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "chamadas_modelo_assistente_identidade_key"
    ON "chamadas_modelo_assistente"("tenantId", "execucaoId", "chamadaId");
CREATE INDEX "chamadas_modelo_assistente_tenantId_userId_ocorreuEm_idx"
    ON "chamadas_modelo_assistente"("tenantId", "userId", "ocorreuEm");
CREATE INDEX "chamadas_modelo_assistente_tenantId_ocorreuEm_idx"
    ON "chamadas_modelo_assistente"("tenantId", "ocorreuEm");
