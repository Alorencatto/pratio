-- AlterEnum
ALTER TYPE "TipoEventoPedido" ADD VALUE 'CAPACIDADE';

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN "diasFuncionamento" INTEGER[] NOT NULL DEFAULT ARRAY[0, 1, 2, 3, 4, 5, 6]::INTEGER[];
ALTER TABLE "tenants" ADD COLUMN "capacidadePedidosDia" INTEGER;
ALTER TABLE "tenants" ADD COLUMN "capacidadeUnidadesDia" INTEGER;

-- CreateTable
CREATE TABLE "bloqueios_agenda" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "motivo" TEXT NOT NULL,
    "criadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bloqueios_agenda_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "bloqueios_agenda_tenantId_inicio_fim_idx" ON "bloqueios_agenda"("tenantId", "inicio", "fim");

ALTER TABLE "bloqueios_agenda" ADD CONSTRAINT "bloqueios_agenda_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "bloqueios_agenda" ADD CONSTRAINT "bloqueios_agenda_intervalo_chk" CHECK ("fim" >= "inicio");
