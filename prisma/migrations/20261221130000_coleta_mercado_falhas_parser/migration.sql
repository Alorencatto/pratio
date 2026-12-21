-- AlterTable
ALTER TABLE "coletas_mercado" ADD COLUMN IF NOT EXISTS "falhasDeParser" INTEGER NOT NULL DEFAULT 0;
