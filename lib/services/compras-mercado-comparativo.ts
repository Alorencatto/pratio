import {
  falhaAindaEscondeDados,
  melhorEconomiaDasLinhas,
  montarLinhasComparativoDoInsumo,
  type ProdutoCatalogoComparativo,
} from "@/lib/domain/comparativo-marcas-mercado"
import type { UnidadeBase } from "@/lib/domain/conversao-unidades"
import type { FiltrosComparativo } from "@/lib/schemas/compras-mercado"
import { idsDosInsumosDaLista } from "@/lib/services/compras-mercado-selecao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const CODIGOS_LOJAS_COMPRAS = ["PAGUE_MENOS", "SAO_VICENTE", "TENDA"] as const

function numero(valor: { toString(): string } | number | null | undefined): number | null {
  if (valor === null || valor === undefined) return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}

function dataIso(valor: Date | null | undefined): string | null {
  return valor ? valor.toISOString() : null
}

function agruparProdutosPorFonte(produtos: readonly ProdutoCatalogoComparativo[]) {
  const produtosPorFonte = new Map<string, ProdutoCatalogoComparativo[]>()
  for (const produto of produtos) {
    const lista = produtosPorFonte.get(produto.fonteId) ?? []
    lista.push(produto)
    produtosPorFonte.set(produto.fonteId, lista)
  }
  return produtosPorFonte
}

/** Comparativo de preços públicos com o custo cadastrado. Sempre no tenant da sessão; nunca altera Insumo. */
export async function listarComparativoDeMercado(tenantId: string, filtros: FiltrosComparativo) {
  const db = prismaDoTenant(tenantId)
  const limite = filtros.limite ?? LIMITE_PADRAO_LISTA
  const marcaFiltro = filtros.marca?.trim() ?? ""
  const ordenarPorEconomia = filtros.economia === "true"
  const varrerTodosInsumos = ordenarPorEconomia || Boolean(marcaFiltro)
  const idsDaLista = filtros.listaId ? await idsDosInsumosDaLista(tenantId, filtros.listaId) : null

  const insumos = await db.insumo.findMany({
    where: {
      ativo: true,
      ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" } } : {}),
      ...(idsDaLista ? { id: { in: idsDaLista } } : {}),
    },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: varrerTodosInsumos ? 500 : limite + 1,
    ...(filtros.cursor && !ordenarPorEconomia ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    select: {
      id: true,
      nome: true,
      unidadeBase: true,
      custoPorUnidadeBaseCentavos: true,
      ligacoesMercado: {
        select: {
          status: true,
          fonteId: true,
          produto: {
            select: {
              id: true,
              nome: true,
              url: true,
              comparavel: true,
              unidadeBase: true,
              precoCentavos: true,
              quantidadeBase: true,
              tamanhoTexto: true,
              coletadoEm: true,
            },
          },
        },
      },
    },
  })

  const [fontes, produtos] = await Promise.all([
    db.mercadoFonte.findMany({
      where: { codigo: { in: [...CODIGOS_LOJAS_COMPRAS] } },
      orderBy: { codigo: "asc" },
    }),
    db.produtoMercado.findMany({
      select: {
        id: true,
        fonteId: true,
        nome: true,
        url: true,
        comparavel: true,
        unidadeBase: true,
        precoCentavos: true,
        quantidadeBase: true,
        tamanhoTexto: true,
        coletadoEm: true,
      },
    }),
  ])
  const produtosPorFonte = agruparProdutosPorFonte(produtos)

  const gruposPorInsumo = insumos
    .map((insumo) => {
      const linhas = montarLinhasComparativoDoInsumo(
        {
          id: insumo.id,
          nome: insumo.nome,
          unidadeBase: insumo.unidadeBase as UnidadeBase,
          custoPorUnidadeBaseCentavos: numero(insumo.custoPorUnidadeBaseCentavos),
          ligacoesMercado: insumo.ligacoesMercado,
        },
        fontes,
        produtosPorFonte,
        { marca: marcaFiltro, ordenarPorEconomia },
      )
      return {
        insumoId: insumo.id,
        nome: insumo.nome,
        linhas,
        melhorEconomia: melhorEconomiaDasLinhas(linhas),
      }
    })
    .filter((grupo) => grupo.linhas.length > 0)

  const ordenados = ordenarPorEconomia
    ? [...gruposPorInsumo].sort((a, b) => {
        const econA = a.melhorEconomia ?? Number.POSITIVE_INFINITY
        const econB = b.melhorEconomia ?? Number.POSITIVE_INFINITY
        if (econA !== econB) return econA - econB
        return a.nome.localeCompare(b.nome, "pt-BR")
      })
    : gruposPorInsumo

  const paginaInsumos = ordenados.slice(0, limite)
  const temMais = ordenarPorEconomia
    ? false
    : marcaFiltro
      ? ordenados.length > limite
      : insumos.length > limite

  return {
    fontes: fontes.map((fonte) => ({
      id: fonte.id,
      codigo: fonte.codigo,
      nome: fonte.nome,
      ultimaColetaOkEm: dataIso(fonte.ultimaColetaOkEm),
      ultimaFalhaEm: dataIso(fonte.ultimaFalhaEm),
      ultimoErro: falhaAindaEscondeDados(fonte, produtosPorFonte.get(fonte.id) ?? [])
        ? fonte.ultimoErro
        : null,
    })),
    itens: paginaInsumos.flatMap((grupo) => grupo.linhas),
    proximoCursor: temMais ? (paginaInsumos.at(-1)?.insumoId ?? null) : null,
  }
}
