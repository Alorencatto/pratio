ALTER TABLE "pedidos" ADD COLUMN "vistoNoPainel" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "pedidos" ALTER COLUMN "vistoNoPainel" SET DEFAULT false;
