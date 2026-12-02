-- RF-311 / ADR 0018: nome e cidade do recebedor para o BR Code do Pix estático.
-- Migration aditiva: duas colunas opcionais; nenhum dado existente é alterado.
ALTER TABLE "tenants"
  ADD COLUMN "pixNomeRecebedor" TEXT,
  ADD COLUMN "pixCidadeRecebedor" TEXT;
