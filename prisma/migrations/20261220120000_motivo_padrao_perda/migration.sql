-- CreateEnum (idempotente: o tipo pode já existir de uma aplicação anterior no ambiente)
DO $$ BEGIN
  CREATE TYPE "MotivoPadraoPerda" AS ENUM ('ERRO_PREPARO', 'SOBRA_DIA', 'VENCIDO', 'ARMAZENAMENTO', 'OUTRO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable
ALTER TABLE "movimentacoes_estoque" ADD COLUMN IF NOT EXISTS "motivoPadrao" "MotivoPadraoPerda";
