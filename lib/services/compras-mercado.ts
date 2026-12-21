import { custoDeExibicao } from "@/lib/domain/insumo"
import { diferencaPercentual, menorPrecoComparavel, normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { sugerirProdutosParaInsumo } from "@/lib/domain/sugestao-produto-mercado"
import { naoEncontrado } from "@/lib/http/erros"
import type { DadosLigacaoInsumoMercado, FiltrosComparativo, FiltrosLigacoes } from "@/lib/schemas/compras-mercado"
import { idsDosInsumosDaLista } from "@/lib/services/compras-mercado-selecao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

function numero(valor: { toString(): string } | number | null | undefined): number | null {
  if (valor === null || valor === undefined) return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}

function dataIso(valor: Date | null | undefined): string | null {
  return valor ? valor.toISOString() : null
}

function falhaDepoisDoSucesso(fonte: { ultimaColetaOkEm: Date | null; ultimaFalhaEm: Date | null }): boolean {
  if (!fonte.ultimaFalhaEm) return false
  if (!fonte.ultimaColetaOkEm) return true
  return fonte.ultimaFalhaEm.getTime() > fonte.ultimaColetaOkEm.getTime()
}

function semDadosDesdeDe(
  fonte: { ultimaColetaOkEm: Date | null; ultimaFalhaEm: Date | null },
): string | null {
  return dataIso(fonte.ultimaColetaOkEm ?? fonte.ultimaFalhaEm)
}

function precoExibicao(precoPorUnidadeBase: number | null, unidadeBase: "G" | "ML" | "UN" | null) {
  if (precoPorUnidadeBase === null || !unidadeBase) return null
  return custoDeExibicao(precoPorUnidadeBase, unidadeBase)
}

/** Comparativo de preços públicos com o custo cadastrado. Sempre no tenant da sessão. */
export async function listarComparativoDeMercado(tenantId: string, filtros: FiltrosComparativo) {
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
    take: filtros.economia === "true" ? 200 : limite + 1,
    ...(filtros.cursor && filtros.economia !== "true" ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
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
          fonte: { select: { id: true, codigo: true, nome: true, ultimaColetaOkEm: true, ultimaFalhaEm: true, ultimoErro: true } },
        },
      },
    },
  })

  const fontes = await db.mercadoFonte.findMany({ orderBy: { codigo: "asc" } })
  const pagina = filtros.economia === "true" ? insumos : insumos.slice(0, limite)

  const itens = pagina.map((insumo) => {
    const unidade = insumo.unidadeBase as "G" | "ML" | "UN"
    const cadastrado = precoExibicao(numero(insumo.custoPorUnidadeBaseCentavos), unidade)
    const mercados = fontes.map((fonte) => {
      const ligacao = insumo.ligacoesMercado.find((item) => item.fonteId === fonte.id)
      const produto = ligacao?.produto
      const falhaRecente = falhaDepoisDoSucesso(fonte)
      if (!ligacao || ligacao.status !== "CONFIRMADO" || !produto) {
        const semDadosDesde = falhaRecente
          ? dataIso(fonte.ultimaFalhaEm)
          : fonte.ultimaColetaOkEm
            ? null
            : semDadosDesdeDe(fonte)
        return {
          fonteId: fonte.id,
          codigo: fonte.codigo,
          nome: fonte.nome,
          status: ligacao?.status ?? "PENDENTE",
          comparavel: false,
          preco: null,
          coletadoEm: null,
          semDadosDesde,
          aviso: fonte.ultimoErro,
        }
      }
      const normalizada = produto.precoCentavos
        ? normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, unidade, {
            tamanhoPagina: produto.tamanhoTexto,
          })
        : null
      const comparavel = Boolean(produto.comparavel && normalizada?.comparavel && normalizada.precoPorUnidadeBaseCentavos !== null)
      const semDadosDoProduto = !produto.coletadoEm || !produto.precoCentavos
      const semDadosDesde = semDadosDoProduto
        ? falhaRecente
          ? dataIso(fonte.ultimaFalhaEm)
          : semDadosDesdeDe(fonte)
        : null
      const aviso = semDadosDoProduto || falhaRecente
        ? fonte.ultimoErro ?? (comparavel ? null : "não comparável")
        : comparavel ? null : "não comparável"
      return {
        fonteId: fonte.id,
        codigo: fonte.codigo,
        nome: fonte.nome,
        status: ligacao.status,
        produtoId: produto.id,
        produtoNome: produto.nome,
        url: produto.url,
        comparavel,
        preco: comparavel ? precoExibicao(normalizada!.precoPorUnidadeBaseCentavos, unidade) : null,
        precoPorUnidadeBaseCentavos: comparavel ? normalizada!.precoPorUnidadeBaseCentavos : null,
        coletadoEm: dataIso(produto.coletadoEm),
        semDadosDesde,
        aviso,
      }
    })
    const menor = menorPrecoComparavel(mercados.map((m) => m.precoPorUnidadeBaseCentavos ?? null))
    const economiaPct = menor !== null && cadastrado
      ? diferencaPercentual(menor, numero(insumo.custoPorUnidadeBaseCentavos) ?? 0)
      : null
    return {
      insumoId: insumo.id,
      nome: insumo.nome,
      unidadeBase: unidade,
      precoCadastrado: cadastrado,
      mercados,
      menorPrecoPorUnidadeBaseCentavos: menor,
      economiaPercentual: economiaPct,
    }
  })

  const ordenados = filtros.economia === "true"
    ? [...itens].sort((a, b) => (a.economiaPercentual ?? 0) - (b.economiaPercentual ?? 0))
    : itens
  const itensPagina = filtros.economia === "true" ? ordenados.slice(0, limite) : ordenados

  return {
    fontes: fontes.map((fonte) => ({
      id: fonte.id,
      codigo: fonte.codigo,
      nome: fonte.nome,
      ultimaColetaOkEm: dataIso(fonte.ultimaColetaOkEm),
      ultimaFalhaEm: dataIso(fonte.ultimaFalhaEm),
      ultimoErro: fonte.ultimoErro,
    })),
    itens: itensPagina,
    proximoCursor:
      filtros.economia === "true"
        ? null
        : insumos.length > limite
          ? itensPagina.at(-1)?.insumoId ?? null
          : null,
  }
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
  const fontes = await db.mercadoFonte.findMany({ orderBy: { codigo: "asc" } })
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
    take: 400,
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
