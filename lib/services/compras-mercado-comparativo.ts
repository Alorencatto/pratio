import { custoDeExibicao } from "@/lib/domain/insumo"
import { diferencaPercentual, menorPrecoComparavel, normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { sugerirProdutosParaInsumo } from "@/lib/domain/sugestao-produto-mercado"
import type { FiltrosComparativo } from "@/lib/schemas/compras-mercado"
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

type ProdutoComparativo = {
  id: string
  fonteId: string
  nome: string
  url: string
  comparavel: boolean
  unidadeBase: string | null
  precoCentavos: number | null
  quantidadeBase: { toString(): string } | number | null
  tamanhoTexto: string | null
  coletadoEm: Date | null
}

type FonteComparativoBruta = {
  id: string
  codigo: string
  nome: string
  ultimaColetaOkEm: Date | null
  ultimaFalhaEm: Date | null
  ultimoErro: string | null
}

function ofertaMaisRecente(produtos: readonly ProdutoComparativo[]): Date | null {
  let recente: Date | null = null
  for (const produto of produtos) {
    if (!produto.coletadoEm) continue
    if (!recente || produto.coletadoEm.getTime() > recente.getTime()) recente = produto.coletadoEm
  }
  return recente
}

/** Falha antiga não esconde oferta gravada depois dela. */
function falhaAindaEscondeDados(fonte: FonteComparativoBruta, produtos: readonly ProdutoComparativo[]): boolean {
  if (!falhaDepoisDoSucesso(fonte)) return false
  const recente = ofertaMaisRecente(produtos)
  if (recente && fonte.ultimaFalhaEm && recente.getTime() > fonte.ultimaFalhaEm.getTime()) return false
  return true
}

function celulaComProduto(
  fonte: FonteComparativoBruta,
  produto: ProdutoComparativo,
  unidade: "G" | "ML" | "UN",
  status: string,
  falhaEsconde: boolean,
) {
  const normalizada = produto.precoCentavos
    ? normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, unidade, {
        tamanhoPagina: produto.tamanhoTexto,
      })
    : null
  const comparavel = Boolean(produto.comparavel && normalizada?.comparavel && normalizada.precoPorUnidadeBaseCentavos !== null)
  const semDadosDoProduto = !produto.coletadoEm || !produto.precoCentavos
  const semDadosDesde = semDadosDoProduto && falhaEsconde
    ? dataIso(fonte.ultimaFalhaEm) ?? semDadosDesdeDe(fonte)
    : semDadosDoProduto
      ? semDadosDesdeDe(fonte)
      : null
  const aviso = semDadosDoProduto || falhaEsconde
    ? fonte.ultimoErro ?? (comparavel ? null : "não comparável")
    : status !== "CONFIRMADO"
      ? `Sugestão: ${produto.nome}. Confirme na aba Ligações.`
      : comparavel ? null : "não comparável"
  return {
    fonteId: fonte.id,
    codigo: fonte.codigo,
    nome: fonte.nome,
    status,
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
}

function melhorProdutoSugerido(
  nomeInsumo: string,
  unidade: "G" | "ML" | "UN",
  produtos: readonly ProdutoComparativo[],
): ProdutoComparativo | null {
  const porId = new Map(produtos.map((produto) => [produto.id, produto]))
  for (const sugestao of sugerirProdutosParaInsumo(nomeInsumo, produtos, 20)) {
    const produto = porId.get(sugestao.id)
    if (!produto?.precoCentavos) continue
    const normalizada = normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, unidade, {
      tamanhoPagina: produto.tamanhoTexto,
    })
    if (produto.comparavel && normalizada.comparavel && normalizada.precoPorUnidadeBaseCentavos !== null) {
      return produto
    }
  }
  return null
}

function agruparProdutosPorFonte(produtos: readonly ProdutoComparativo[]) {
  const produtosPorFonte = new Map<string, ProdutoComparativo[]>()
  for (const produto of produtos) {
    const lista = produtosPorFonte.get(produto.fonteId) ?? []
    lista.push(produto)
    produtosPorFonte.set(produto.fonteId, lista)
  }
  return produtosPorFonte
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
  const produtos = await db.produtoMercado.findMany({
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
  })
  const produtosPorFonte = agruparProdutosPorFonte(produtos)
  const pagina = filtros.economia === "true" ? insumos : insumos.slice(0, limite)

  const itens = pagina.map((insumo) => {
    const unidade = insumo.unidadeBase as "G" | "ML" | "UN"
    const cadastrado = precoExibicao(numero(insumo.custoPorUnidadeBaseCentavos), unidade)
    const mercados = fontes.map((fonte) => {
      const produtosDaFonte = produtosPorFonte.get(fonte.id) ?? []
      const falhaEsconde = falhaAindaEscondeDados(fonte, produtosDaFonte)
      const ligacao = insumo.ligacoesMercado.find((item) => item.fonteId === fonte.id)
      if (ligacao?.status === "CONFIRMADO" && ligacao.produto) {
        return celulaComProduto(fonte, { ...ligacao.produto, fonteId: fonte.id }, unidade, "CONFIRMADO", falhaEsconde)
      }
      if (ligacao?.status === "NAO_VENDIDO") {
        return {
          fonteId: fonte.id,
          codigo: fonte.codigo,
          nome: fonte.nome,
          status: "NAO_VENDIDO",
          comparavel: false,
          preco: null,
          precoPorUnidadeBaseCentavos: null,
          coletadoEm: null,
          semDadosDesde: null,
          aviso: "não vendido aqui",
        }
      }
      const sugerido = melhorProdutoSugerido(insumo.nome, unidade, produtosDaFonte)
      if (sugerido) {
        return celulaComProduto(fonte, sugerido, unidade, "PENDENTE", false)
      }
      const semDadosDesde = falhaEsconde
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
        precoPorUnidadeBaseCentavos: null,
        coletadoEm: null,
        semDadosDesde,
        aviso: falhaEsconde
          ? fonte.ultimoErro
          : produtosDaFonte.length
            ? "confirme na aba Ligações"
            : fonte.ultimoErro,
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
      ultimoErro: falhaAindaEscondeDados(fonte, produtosPorFonte.get(fonte.id) ?? [])
        ? fonte.ultimoErro
        : null,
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
