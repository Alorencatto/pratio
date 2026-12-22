import { sugerirProdutosParaInsumo } from "@/lib/domain/sugestao-produto-mercado"
import { naoEncontrado } from "@/lib/http/erros"
import type { DadosLigacaoInsumoMercado, FiltrosLigacoes } from "@/lib/schemas/compras-mercado"
import { idsDosInsumosDaLista } from "@/lib/services/compras-mercado-selecao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const CODIGOS_LOJAS_COMPRAS = ["PAGUE_MENOS", "SAO_VICENTE", "TENDA"] as const

export { listarComparativoDeMercado } from "@/lib/services/compras-mercado-comparativo"

function numero(valor: { toString(): string } | number | null | undefined): number | null {
  if (valor === null || valor === undefined) return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}

export async function listarLigacoesDeMercado(tenantId: string, filtros: FiltrosLigacoes) {
  const db = prismaDoTenant(tenantId)
  const limite = filtros.limite ?? LIMITE_PADRAO_LISTA
  const idsDaLista = filtros.listaId ? await idsDosInsumosDaLista(tenantId, filtros.listaId) : null
  const insumos = await db.insumo.findMany({
    where: {
      ativo: true,
      ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" } } : {}),
      ...(idsDaLista ? { id: { in: idsDaLista } } : {}),
    },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    select: { id: true, nome: true, unidadeBase: true },
  })
  const pagina = insumos.slice(0, limite)
  const fontes = await db.mercadoFonte.findMany({
    where: { codigo: { in: [...CODIGOS_LOJAS_COMPRAS] } },
    orderBy: { codigo: "asc" },
  })
  const ligacoes = await db.ligacaoInsumoMercado.findMany({
    where: { insumoId: { in: pagina.map((item) => item.id) } },
    include: { produto: { select: { id: true, nome: true } } },
  })

  const itens = pagina.map((insumo) => ({
    insumoId: insumo.id,
    nome: insumo.nome,
    unidadeBase: insumo.unidadeBase,
    mercados: fontes.map((fonte) => {
      const ligacao = ligacoes.find((item) => item.insumoId === insumo.id && item.fonteId === fonte.id)
      return {
        fonteId: fonte.id,
        codigo: fonte.codigo,
        nome: fonte.nome,
        status: ligacao?.status ?? "PENDENTE",
        produtoId: ligacao?.produtoId ?? null,
        produtoNome: ligacao?.produto?.nome ?? null,
      }
    }),
  })).filter((item) => filtros.status === "todos" || item.mercados.some((m) => m.status === filtros.status))

  return {
    itens,
    proximoCursor: insumos.length > limite ? pagina.at(-1)?.id ?? null : null,
  }
}

export async function salvarLigacaoDeMercado(tenantId: string, dados: DadosLigacaoInsumoMercado) {
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({ where: { id: dados.insumoId }, select: { id: true } })
  if (!insumo) throw naoEncontrado("Insumo")
  const fonte = await db.mercadoFonte.findFirst({ where: { id: dados.fonteId }, select: { id: true } })
  if (!fonte) throw naoEncontrado("Mercado")
  if (dados.status === "CONFIRMADO") {
    if (!dados.produtoId) throw naoEncontrado("Produto")
    const produto = await db.produtoMercado.findFirst({
      where: { id: dados.produtoId, fonteId: dados.fonteId },
      select: { id: true },
    })
    if (!produto) throw naoEncontrado("Produto")
  }

  return db.ligacaoInsumoMercado.upsert({
    where: { tenantId_insumoId_fonteId: { tenantId, insumoId: dados.insumoId, fonteId: dados.fonteId } },
    create: {
      tenantId,
      insumoId: dados.insumoId,
      fonteId: dados.fonteId,
      produtoId: dados.status === "CONFIRMADO" ? dados.produtoId ?? null : null,
      status: dados.status,
    },
    update: {
      produtoId: dados.status === "CONFIRMADO" ? dados.produtoId ?? null : null,
      status: dados.status,
    },
  })
}

export async function sugerirProdutosDoMercado(tenantId: string, insumoId: string, fonteId: string) {
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({ where: { id: insumoId }, select: { id: true, nome: true } })
  if (!insumo) throw naoEncontrado("Insumo")
  const produtos = await db.produtoMercado.findMany({
    where: { fonteId },
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
  })
  return sugerirProdutosParaInsumo(insumo.nome, produtos)
}

export async function listarHistoricoDeOferta(tenantId: string, produtoId: string, cursor?: string, limite = LIMITE_PADRAO_LISTA) {
  const db = prismaDoTenant(tenantId)
  const produto = await db.produtoMercado.findFirst({
    where: { id: produtoId },
    select: { id: true, nome: true, fonte: { select: { nome: true, codigo: true } } },
  })
  if (!produto) throw naoEncontrado("Produto")
  const linhas = await db.ofertaMercado.findMany({
    where: { produtoId },
    orderBy: [{ coletadoEm: "desc" }, { id: "desc" }],
    take: limite + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, precoCentavos: true, precoPorUnidadeBaseCentavos: true, coletadoEm: true },
  })
  const itens = linhas.slice(0, limite).map((linha) => ({
    id: linha.id,
    precoCentavos: linha.precoCentavos,
    precoPorUnidadeBaseCentavos: numero(linha.precoPorUnidadeBaseCentavos),
    coletadoEm: linha.coletadoEm.toISOString(),
  }))
  return {
    produto,
    itens,
    proximoCursor: linhas.length > limite ? itens.at(-1)?.id ?? null : null,
  }
}
