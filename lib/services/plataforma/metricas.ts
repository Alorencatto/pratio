import {
  calcularMetricasDeProduto,
  EVENTOS_DE_PRODUTO,
  type NomeEventoProduto,
  type ResumoMetricasProduto,
} from "@/lib/domain/metricas-produto"
import { prisma } from "@/lib/prisma"
import { ENTIDADE_EVENTO_PRODUTO } from "@/lib/services/eventos-produto"

const SET_EVENTOS = new Set<string>(EVENTOS_DE_PRODUTO)

/** Consolida as métricas de produto da seção 17 sem PII para o backoffice (#37 / #27). */
export async function obterMetricasDeProdutoDaPlataforma(): Promise<ResumoMetricasProduto> {
  const [tenants, logs, produtos] = await Promise.all([
    prisma.tenant.findMany({
      where: { status: { not: "CANCELADO" } },
      select: { id: true, createdAt: true },
    }),
    prisma.auditLog.findMany({
      where: { entidade: ENTIDADE_EVENTO_PRODUTO },
      select: { tenantId: true, acao: true, createdAt: true },
    }),
    prisma.produto.findMany({
      where: { ativo: true },
      select: { tenantId: true, custoTotalCentavos: true },
    }),
  ])

  const eventos = logs
    .filter((l) => SET_EVENTOS.has(l.acao))
    .map((l) => ({
      tenantId: l.tenantId,
      evento: l.acao as NomeEventoProduto,
      ocorridoEm: l.createdAt,
    }))

  return calcularMetricasDeProduto({
    tenants: tenants.map((t) => ({ id: t.id, criadoEm: t.createdAt })),
    eventos,
    produtosAtivos: produtos.map((p) => ({
      tenantId: p.tenantId,
      temCustoCalculado: Number(p.custoTotalCentavos) > 0,
    })),
  })
}
