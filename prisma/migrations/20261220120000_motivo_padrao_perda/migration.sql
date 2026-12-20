-- CreateEnum
CREATE TYPE "MotivoPadraoPerda" AS ENUM ('ERRO_PREPARO', 'SOBRA_DIA', 'VENCIDO', 'ARMAZENAMENTO', 'OUTRO');

-- AlterTable
ALTER TABLE "movimentacoes_estoque" ADD COLUMN "motivoPadrao" "MotivoPadraoPerda";
