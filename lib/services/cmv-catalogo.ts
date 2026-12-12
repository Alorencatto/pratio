import type { UnidadeBase } from "@/lib/domain/conversao-unidades"
import { explodirInsumos } from "@/lib/domain/explosao-insumos"
import type { CatalogoDeProducao } from "@/lib/domain/explosao-insumos"
import type { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

type Db = ReturnType<typeof prismaDoTenant>

function soUnicos(ids: (string | null | undefined)[]): string[] {
  return [...new Set(ids.filter((id): id is string => Boolean(id)))]
}

export async function carregarCatalogoParaCmv(
  db: Db,
  produtoIds: string[],
): Promise<CatalogoDeProducao> {
  if (produtoIds.length === 0) {
    return { produtos: new Map(), receitas: new Map(), insumos: new Map() }
  }
  const produtosDb = await db.produto.findMany({
    where: { id: { in: produtoIds } },
    select: {
      id: true,
      nome: true,
      itens: { select: { insumoId: true, receitaId: true, quantidade: true, unidade: true } },
    },
  })
  const selecaoDeReceita = {
    id: true,
    nome: true,
    rendimentoQtde: true,
    rendimentoUnidade: true,
    perdaPercent: true,
    itens: {
      select: {
        insumoId: true,
        subReceitaId: true,
        quantidade: true,
        unidade: true,
        quantidadeEhBruta: true,
      },
    },
  } as const
  const nivel1 = await db.receita.findMany({
    where: { id: { in: soUnicos(produtosDb.flatMap((p) => p.itens.map((i) => i.receitaId))) } },
    select: selecaoDeReceita,
  })
  const conhecidas = new Set(nivel1.map((r) => r.id))
  const nivel2 = await db.receita.findMany({
    where: {
      id: {
        in: soUnicos(nivel1.flatMap((r) => r.itens.map((i) => i.subReceitaId))).filter(
          (id) => !conhecidas.has(id),
        ),
      },
    },
    select: selecaoDeReceita,
  })
  const receitasDb = [...nivel1, ...nivel2]
  const insumosDb = await db.insumo.findMany({
    where: {
      id: {
        in: soUnicos([
          ...produtosDb.flatMap((p) => p.itens.map((i) => i.insumoId)),
          ...receitasDb.flatMap((r) => r.itens.map((i) => i.insumoId)),
        ]),
      },
    },
    select: { id: true, nome: true, unidadeBase: true, fatorCorrecao: true },
  })
  return {
    produtos: new Map(produtosDb.map((p) => [p.id, { id: p.id, nome: p.nome, itens: p.itens }])),
    receitas: new Map(receitasDb.map((r) => [r.id, r])),
    insumos: new Map(
      insumosDb.map((i) => [
        i.id,
        {
          id: i.id,
          nome: i.nome,
          unidadeBase: i.unidadeBase as UnidadeBase,
          fatorCorrecao: i.fatorCorrecao,
        },
      ]),
    ),
  }
}

export function explodirTeoricoDoPeriodo(
  qtdePorProduto: Map<string, number>,
  catalogo: CatalogoDeProducao,
): Map<string, string> {
  const producao = [...qtdePorProduto.entries()]
    .filter(([, q]) => q > 0)
    .map(([produtoId, quantidade]) => ({ produtoId, quantidade }))
  if (producao.length === 0) return new Map()
  try {
    return new Map(
      explodirInsumos(producao, catalogo).map((n) => [n.insumoId, n.quantidade.toString()] as const),
    )
  } catch {
    return new Map()
  }
}

export { soUnicos }
