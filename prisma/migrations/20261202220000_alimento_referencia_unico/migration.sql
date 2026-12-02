-- O índice único por fonte versionada foi acrescentado à migration já aplicada.
-- Este passo cobre bancos que ficaram com a chave antiga (fonte, codigoFonte).
DROP INDEX IF EXISTS "alimentos_referencia_fonte_codigoFonte_key";
CREATE UNIQUE INDEX IF NOT EXISTS "alimentos_referencia_fonteNutricionalId_codigoFonte_key" ON "alimentos_referencia"("fonteNutricionalId", "codigoFonte");
CREATE INDEX IF NOT EXISTS "alimentos_referencia_fonte_codigoFonte_idx" ON "alimentos_referencia"("fonte", "codigoFonte");
