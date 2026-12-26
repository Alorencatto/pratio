CREATE TABLE "configuracoes_pesquisa_mercado" (
    "tenantId" TEXT NOT NULL,
    "cep" TEXT NOT NULL,
    "mercados" "CodigoMercadoSalto"[] NOT NULL,
    "alimentos" TEXT[] NOT NULL,
    "usarIa" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "configuracoes_pesquisa_mercado_pkey" PRIMARY KEY ("tenantId"),
    CONSTRAINT "configuracoes_pesquisa_mercado_tenantId_fkey"
        FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
