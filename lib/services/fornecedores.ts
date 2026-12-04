import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import type { FornecedorParaLista } from "@/lib/domain/fornecedores"
import type { FiltrosFornecedores } from "@/lib/schemas/fornecedor"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const SELECAO_FORNECEDOR = {
  id: true,
  nome: true,
  telefone: true,
  observacoes: true,
  ativo: true,
} as const

export type FornecedorData = FornecedorParaLista

/** RF-109: lista fornecedores do tenant em ordem alfabética. */
export async function listarFornecedores(
  tenantId: string,
  filtros: FiltrosFornecedores = { ativo: "true", limite: LIMITE_PADRAO_LISTA },
) {
  const filtroAtivo = filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "false" ? false : true }
  const linhas = await prismaDoTenant(tenantId).fornecedor.findMany({
    where: {
      ...filtroAtivo,
      ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" } } : {}),
    },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    select: SELECAO_FORNECEDOR,
  })

  const itens = linhas.slice(0, filtros.limite)
  return {
    itens,
    proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null,
  }
}

export async function obterFornecedor(tenantId: string, id: string): Promise<FornecedorData | null> {
  return prismaDoTenant(tenantId).fornecedor.findFirst({
    where: { id },
    select: SELECAO_FORNECEDOR,
  })
}
