-- Adiciona novos mercados disponíveis no motor de busca via CLI.
ALTER TYPE "CodigoMercadoSalto" ADD VALUE IF NOT EXISTS 'SONDA';
ALTER TYPE "CodigoMercadoSalto" ADD VALUE IF NOT EXISTS 'MAX_ATACADISTA';
ALTER TYPE "CodigoMercadoSalto" ADD VALUE IF NOT EXISTS 'DELTA';
