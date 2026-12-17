import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { explodirInsumos, type CatalogoDeProducao } from "@/lib/domain/explosao-insumos"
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

/** Tempo e modo de preparo de uma receita (ou sub-receita) usada pelo produto. */
export interface PreparoDaFicha {
  receitaId: string
  nome: string
  modoPreparo: string | null
  tempoPreparoMin: number | null
}

export interface FichaTecnicaDoProduto {
  produtoId: string
  itens: ItemDaFichaTecnica[]
  insumos: InsumoDaFichaTecnica[]
  preparos: PreparoDaFicha[]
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

/** Prepara o modo de preparo das receitas e sub-receitas do produto, uma vez cada, só quando preenchido. */
function preparosDoProduto(produtoId: string, catalogo: CatalogoDeProducao): PreparoDaFicha[] {
  const preparos: PreparoDaFicha[] = []
  const vistos = new Set<string>()
  const visitar = (receitaId: string) => {
    if (vistos.has(receitaId)) return
    vistos.add(receitaId)
    const receita = catalogo.receitas.get(receitaId)
    if (!receita) return
    const modoPreparo = receita.modoPreparo?.trim() || null
    const tempoPreparoMin = receita.tempoPreparoMin ?? null
    if (modoPreparo || tempoPreparoMin !== null) {
      preparos.push({ receitaId, nome: receita.nome ?? "Receita", modoPreparo, tempoPreparoMin })
    }
    for (const item of receita.itens) {
      if (item.subReceitaId) visitar(item.subReceitaId)
    }
  }
  for (const item of catalogo.produtos.get(produtoId)?.itens ?? []) {
    if (item.receitaId) visitar(item.receitaId)
  }
  return preparos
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
    fichas[total.produtoId] = {
      produtoId: total.produtoId,
      itens,
      insumos,
      preparos: preparosDoProduto(total.produtoId, calculado.catalogo),
    }
  }
  return fichas
}
