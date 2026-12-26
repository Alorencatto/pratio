import type { ConfiguracaoPesquisaMercadoData } from "@/lib/schemas/pesquisa-mercado"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function lerConfiguracaoPesquisaMercado(tenantId: string): Promise<ConfiguracaoPesquisaMercadoData> {
  return await prismaDoTenant(tenantId).configuracaoPesquisaMercado.findUnique({
    where: { tenantId },
    select: { cep: true, mercados: true, alimentos: true, usarIa: true },
  }) ?? {
    cep: "13324240",
    mercados: ["PAGUE_MENOS", "SAO_VICENTE", "TENDA"],
    alimentos: [],
    usarIa: false,
  }
}

export async function salvarConfiguracaoPesquisaMercado(tenantId: string, dados: ConfiguracaoPesquisaMercadoData) {
  return prismaDoTenant(tenantId).configuracaoPesquisaMercado.upsert({
    where: { tenantId },
    create: { ...dados, tenantId },
    update: dados,
    select: { cep: true, mercados: true, alimentos: true, usarIa: true },
  })
}
