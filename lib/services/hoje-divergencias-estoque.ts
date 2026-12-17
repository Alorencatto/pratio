import { MOTIVO_DIVERGENCIA_ESTOQUE } from "@/lib/domain/divergencia-de-estoque"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function listarDivergenciasDeEstoqueDoHoje(tenantId: string) {
  const movimentacoes = await prismaDoTenant(tenantId).movimentacaoEstoque.findMany({
    where: {
      tipoItem: "INSUMO",
      tipo: "AJUSTE",
      motivo: MOTIVO_DIVERGENCIA_ESTOQUE,
      insumoId: { not: null },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 15,
    select: {
      id: true, insumoId: true, quantidade: true, motivo: true, createdAt: true,
      insumo: { select: { nome: true, unidadeBase: true } },
    },
  })

  return movimentacoes.map((movimentacao) => {
    const unidade = movimentacao.insumo?.unidadeBase
    return {
      id: movimentacao.id,
      insumoId: movimentacao.insumoId!,
      nome: movimentacao.insumo?.nome ?? "Insumo",
      unidade: unidade === "G" || unidade === "ML" || unidade === "UN" ? unidade : "UN",
      quantidade: movimentacao.quantidade.toString(),
      motivo: movimentacao.motivo ?? MOTIVO_DIVERGENCIA_ESTOQUE,
      criadoEm: movimentacao.createdAt.toISOString(),
    }
  })
}
