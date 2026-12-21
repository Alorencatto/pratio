import {
  celulaComProduto,
  celulaSemOfertaNaLinha,
  chaveBaseDoProduto,
  dataIsoComparativo,
  falhaAindaEscondeDados,
  nomeProdutoContemMarca,
  precoExibicaoComparativo,
  semDadosDesdeDe,
  type CelulaMercadoComparativo,
  type FonteCatalogoComparativo,
  type InsumoParaComparativo,
  type LinhaComparativoMercado,
  type ProdutoCatalogoComparativo,
} from "@/lib/domain/comparativo-marcas-mercado-celulas"
import { diferencaPercentual, menorPrecoComparavel, normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { sugerirProdutosParaInsumo } from "@/lib/domain/sugestao-produto-mercado"

export {
  falhaAindaEscondeDados,
  nomeProdutoContemMarca,
  type CelulaMercadoComparativo,
  type FonteCatalogoComparativo,
  type InsumoParaComparativo,
  type LigacaoInsumoComparativo,
  type LinhaComparativoMercado,
  type PrecoExibicaoComparativo,
  type ProdutoCatalogoComparativo,
} from "@/lib/domain/comparativo-marcas-mercado-celulas"

type CandidatoFonte = {
  chaveBase: string
  celula: CelulaMercadoComparativo
}

function candidatosDaFonteParaInsumo(
  insumo: InsumoParaComparativo,
  fonte: FonteCatalogoComparativo,
  produtosDaFonte: readonly ProdutoCatalogoComparativo[],
  marcaFiltro: string,
): CandidatoFonte[] {
  const ligacao = insumo.ligacoesMercado.find((item) => item.fonteId === fonte.id)
  if (ligacao?.status === "NAO_VENDIDO") return []

  const falhaEsconde = falhaAindaEscondeDados(fonte, produtosDaFonte)
  const candidatos: CandidatoFonte[] = []
  let idConfirmado: string | null = null

  if (ligacao?.status === "CONFIRMADO" && ligacao.produto) {
    idConfirmado = ligacao.produto.id
    if (nomeProdutoContemMarca(ligacao.produto.nome, marcaFiltro)) {
      const produtoConfirmado: ProdutoCatalogoComparativo = { ...ligacao.produto, fonteId: fonte.id }
      candidatos.push({
        chaveBase: chaveBaseDoProduto(produtoConfirmado, insumo.unidadeBase),
        celula: celulaComProduto(fonte, produtoConfirmado, insumo.unidadeBase, "CONFIRMADO", falhaEsconde),
      })
    }
  }

  if (!produtosDaFonte.length) return candidatos

  const porId = new Map(produtosDaFonte.map((produto) => [produto.id, produto]))
  const sugestoes = sugerirProdutosParaInsumo(insumo.nome, produtosDaFonte, produtosDaFonte.length)
  for (const sugestao of sugestoes) {
    if (sugestao.id === idConfirmado) continue
    const produto = porId.get(sugestao.id)
    if (!produto?.precoCentavos) continue
    if (!nomeProdutoContemMarca(produto.nome, marcaFiltro)) continue
    const normalizada = normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, insumo.unidadeBase, {
      tamanhoPagina: produto.tamanhoTexto,
    })
    if (!produto.comparavel || !normalizada.comparavel || normalizada.precoPorUnidadeBaseCentavos === null) {
      continue
    }
    candidatos.push({
      chaveBase: chaveBaseDoProduto(produto, insumo.unidadeBase),
      celula: celulaComProduto(fonte, produto, insumo.unidadeBase, "PENDENTE", false),
    })
  }

  return candidatos
}

function linhaSemOfertasDoInsumo(
  insumo: InsumoParaComparativo,
  fontes: readonly FonteCatalogoComparativo[],
  produtosPorFonte: ReadonlyMap<string, readonly ProdutoCatalogoComparativo[]>,
): LinhaComparativoMercado {
  const cadastrado = precoExibicaoComparativo(insumo.custoPorUnidadeBaseCentavos, insumo.unidadeBase)
  const mercados: CelulaMercadoComparativo[] = fontes.map((fonte) => {
    const produtosDaFonte = produtosPorFonte.get(fonte.id) ?? []
    const falhaEsconde = falhaAindaEscondeDados(fonte, produtosDaFonte)
    const ligacao = insumo.ligacoesMercado.find((item) => item.fonteId === fonte.id)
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
    const semDadosDesde = falhaEsconde
      ? dataIsoComparativo(fonte.ultimaFalhaEm)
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

  return {
    linhaId: insumo.id,
    insumoId: insumo.id,
    nome: insumo.nome,
    produtoNome: null,
    confirmada: false,
    unidadeBase: insumo.unidadeBase,
    precoCadastrado: cadastrado,
    mercados,
    menorPrecoPorUnidadeBaseCentavos: null,
    economiaPercentual: null,
  }
}

/**
 * Monta as linhas comparativas de um insumo (uma por produto encontrado entre os mercados).
 * Com filtro de marca sem correspondência, devolve lista vazia sem recair na sugestão única.
 */
export function montarLinhasComparativoDoInsumo(
  insumo: InsumoParaComparativo,
  fontes: readonly FonteCatalogoComparativo[],
  produtosPorFonte: ReadonlyMap<string, readonly ProdutoCatalogoComparativo[]>,
  opcoes: { marca?: string; ordenarPorEconomia?: boolean } = {},
): LinhaComparativoMercado[] {
  const marcaFiltro = opcoes.marca?.trim() ?? ""
  const cadastrado = precoExibicaoComparativo(insumo.custoPorUnidadeBaseCentavos, insumo.unidadeBase)
  const grupos = new Map<string, Map<string, CelulaMercadoComparativo>>()

  for (const fonte of fontes) {
    const produtosDaFonte = produtosPorFonte.get(fonte.id) ?? []
    const candidatos = candidatosDaFonteParaInsumo(insumo, fonte, produtosDaFonte, marcaFiltro)
    for (const candidato of candidatos) {
      let chave = candidato.chaveBase
      if (grupos.get(chave)?.has(fonte.id)) {
        chave = `${candidato.chaveBase}#${candidato.celula.produtoId ?? fonte.id}`
      }
      const porFonte = grupos.get(chave) ?? new Map<string, CelulaMercadoComparativo>()
      porFonte.set(fonte.id, candidato.celula)
      grupos.set(chave, porFonte)
    }
  }

  if (grupos.size === 0) {
    return marcaFiltro ? [] : [linhaSemOfertasDoInsumo(insumo, fontes, produtosPorFonte)]
  }

  const statusLigacaoPorFonte = new Map(insumo.ligacoesMercado.map((item) => [item.fonteId, item.status]))
  const linhas: LinhaComparativoMercado[] = []

  for (const [chave, porFonte] of grupos.entries()) {
    const mercados = fontes.map(
      (fonte) => porFonte.get(fonte.id) ?? celulaSemOfertaNaLinha(fonte, statusLigacaoPorFonte.get(fonte.id)),
    )
    const celulaConfirmada = mercados.find((m) => m.status === "CONFIRMADO" && m.produtoNome)
    const primeiraComNome = mercados.find((m) => m.produtoNome)
    const produtoNome = celulaConfirmada?.produtoNome ?? primeiraComNome?.produtoNome ?? null
    const confirmada = mercados.some((m) => m.status === "CONFIRMADO")
    const menor = menorPrecoComparavel(mercados.map((m) => m.precoPorUnidadeBaseCentavos))
    const economiaPct =
      menor !== null && cadastrado
        ? diferencaPercentual(menor, insumo.custoPorUnidadeBaseCentavos ?? 0)
        : null

    linhas.push({
      linhaId: `${insumo.id}:${chave}`,
      insumoId: insumo.id,
      nome: insumo.nome,
      produtoNome,
      confirmada,
      unidadeBase: insumo.unidadeBase,
      precoCadastrado: cadastrado,
      mercados,
      menorPrecoPorUnidadeBaseCentavos: menor,
      economiaPercentual: economiaPct,
    })
  }

  return linhas.sort((a, b) => {
    if (opcoes.ordenarPorEconomia) {
      const econA = a.economiaPercentual ?? Number.POSITIVE_INFINITY
      const econB = b.economiaPercentual ?? Number.POSITIVE_INFINITY
      if (econA !== econB) return econA - econB
    }
    if (a.confirmada !== b.confirmada) return Number(b.confirmada) - Number(a.confirmada)
    const compNome = (a.produtoNome ?? "").localeCompare(b.produtoNome ?? "", "pt-BR")
    if (compNome !== 0) return compNome
    return a.linhaId.localeCompare(b.linhaId)
  })
}

/** Maior economia (menor percentual em relação ao cadastrado) entre as linhas visíveis de um insumo. */
export function melhorEconomiaDasLinhas(linhas: readonly LinhaComparativoMercado[]): number | null {
  const valores = linhas
    .map((linha) => linha.economiaPercentual)
    .filter((valor): valor is number => typeof valor === "number" && Number.isFinite(valor))
  if (!valores.length) return null
  return Math.min(...valores)
}
