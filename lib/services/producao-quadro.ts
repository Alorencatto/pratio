import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { explodirInsumos } from "@/lib/domain/explosao-insumos"
import type { OrdemPorProdutoNoDia } from "@/lib/domain/producao-quadro"
import type { PeriodoDaRequisicao } from "@/lib/schemas/producao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import type { PlanoCalculado } from "./producao"

type UnidadeBase = "G" | "ML" | "UN"

export interface ItemDaFichaTecnica {
  tipo: "RECEITA" | "INSUMO"
  nome: string
  quantidade: number
  unidade: string
}

export interface InsumoDaFichaTecnica {
  insumoId: string
  nome: string
  unidade: UnidadeBase
  quantidadePorUnidade: number
}

export interface FichaTecnicaDoProduto {
  produtoId: string
  itens: ItemDaFichaTecnica[]
  insumos: InsumoDaFichaTecnica[]
}

/** Lê as ordens de produção existentes no período para compor o progresso quando Estoque está ativo (RF-505). */
export async function obterOrdensDoPeriodo(
  tenantId: string,
  periodo: PeriodoDaRequisicao,
): Promise<Map<ISODateString, Map<string, OrdemPorProdutoNoDia>>> {
  const ordens = await prismaDoTenant(tenantId).ordemProducao.findMany({
    where: { data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) } },
    select: { data: true, status: true, itens: { select: { produtoId: true, qtdeProduzida: true } } },
  })
  const mapa = new Map<ISODateString, Map<string, OrdemPorProdutoNoDia>>()
  for (const ordem of ordens) {
    const data = daDataDoBanco(ordem.data)
    const itens = new Map<string, OrdemPorProdutoNoDia>()
    for (const item of ordem.itens) {
      itens.set(item.produtoId, { qtdeProduzida: item.qtdeProduzida, status: ordem.status })
    }
    mapa.set(data, itens)
  }
  return mapa
}

/** Projeta ficha técnica e insumos por unidade sem campos financeiros (seguro para todos os papéis de produção). */
export function projetarFichasTecnicas(calculado: PlanoCalculado): Record<string, FichaTecnicaDoProduto> {
  const fichas: Record<string, FichaTecnicaDoProduto> = {}
  for (const total of calculado.plano.totaisPorProduto) {
    const produto = calculado.catalogo.produtos.get(total.produtoId)
    const itens: ItemDaFichaTecnica[] = (produto?.itens ?? []).map((item) => {
      if (item.receitaId) {
        const receita = calculado.catalogo.receitas.get(item.receitaId)
        return {
          tipo: "RECEITA",
          nome: receita?.nome ?? "Receita",
          quantidade: Number(item.quantidade),
          unidade: item.unidade,
        }
      }
      const insumo = item.insumoId ? calculado.catalogo.insumos.get(item.insumoId) : undefined
      return {
        tipo: "INSUMO",
        nome: insumo?.nome ?? "Insumo",
        quantidade: Number(item.quantidade),
        unidade: item.unidade,
      }
    })
    const insumos = explodirInsumos([{ produtoId: total.produtoId, quantidade: 1 }], calculado.catalogo, false).map(
      (item) => ({
        insumoId: item.insumoId,
        nome: calculado.catalogo.insumos.get(item.insumoId)?.nome ?? "Insumo",
        unidade: item.unidadeBase,
        quantidadePorUnidade: Number(item.quantidade),
      }),
    )
    fichas[total.produtoId] = { produtoId: total.produtoId, itens, insumos }
  }
  return fichas
}
