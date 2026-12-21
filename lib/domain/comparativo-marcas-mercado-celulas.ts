import { normalizarNomeDaNota } from "@/lib/domain/correspondencia-de-insumo"
import type { UnidadeBase } from "@/lib/domain/conversao-unidades"
import { custoDeExibicao } from "@/lib/domain/insumo"
import { normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"

export type PrecoExibicaoComparativo = { valor: number; rotulo: string }

export type ProdutoCatalogoComparativo = {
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

export type FonteCatalogoComparativo = {
  id: string
  codigo: string
  nome: string
  ultimaColetaOkEm: Date | null
  ultimaFalhaEm: Date | null
  ultimoErro: string | null
}

export type LigacaoInsumoComparativo = {
  status: string
  fonteId: string
  produto: Omit<ProdutoCatalogoComparativo, "fonteId"> | null
}

export type InsumoParaComparativo = {
  id: string
  nome: string
  unidadeBase: UnidadeBase
  custoPorUnidadeBaseCentavos: number | null
  ligacoesMercado: readonly LigacaoInsumoComparativo[]
}

export type CelulaMercadoComparativo = {
  fonteId: string
  codigo: string
  nome: string
  status: string
  produtoId?: string
  produtoNome?: string
  url?: string
  comparavel: boolean
  preco: PrecoExibicaoComparativo | null
  precoPorUnidadeBaseCentavos: number | null
  coletadoEm: string | null
  semDadosDesde: string | null
  aviso: string | null
}

export type LinhaComparativoMercado = {
  linhaId: string
  insumoId: string
  nome: string
  produtoNome: string | null
  confirmada: boolean
  unidadeBase: UnidadeBase
  precoCadastrado: PrecoExibicaoComparativo | null
  mercados: CelulaMercadoComparativo[]
  menorPrecoPorUnidadeBaseCentavos: number | null
  economiaPercentual: number | null
}

export function dataIsoComparativo(valor: Date | null | undefined): string | null {
  return valor ? valor.toISOString() : null
}

function falhaDepoisDoSucesso(fonte: { ultimaColetaOkEm: Date | null; ultimaFalhaEm: Date | null }): boolean {
  if (!fonte.ultimaFalhaEm) return false
  if (!fonte.ultimaColetaOkEm) return true
  return fonte.ultimaFalhaEm.getTime() > fonte.ultimaColetaOkEm.getTime()
}

export function semDadosDesdeDe(fonte: { ultimaColetaOkEm: Date | null; ultimaFalhaEm: Date | null }): string | null {
  return dataIsoComparativo(fonte.ultimaColetaOkEm ?? fonte.ultimaFalhaEm)
}

export function precoExibicaoComparativo(precoPorUnidadeBase: number | null, unidadeBase: UnidadeBase | null) {
  if (precoPorUnidadeBase === null || !unidadeBase) return null
  return custoDeExibicao(precoPorUnidadeBase, unidadeBase)
}

function ofertaMaisRecente(produtos: readonly ProdutoCatalogoComparativo[]): Date | null {
  let recente: Date | null = null
  for (const produto of produtos) {
    if (!produto.coletadoEm) continue
    if (!recente || produto.coletadoEm.getTime() > recente.getTime()) recente = produto.coletadoEm
  }
  return recente
}

/** Falha antiga não esconde oferta gravada depois dela. */
export function falhaAindaEscondeDados(
  fonte: FonteCatalogoComparativo,
  produtos: readonly ProdutoCatalogoComparativo[],
): boolean {
  if (!falhaDepoisDoSucesso(fonte)) return false
  const recente = ofertaMaisRecente(produtos)
  if (recente && fonte.ultimaFalhaEm && recente.getTime() > fonte.ultimaFalhaEm.getTime()) return false
  return true
}

/** Verifica se o nome do produto contém o texto de marca informado, sem diferenciar maiúsculas ou acentos. */
export function nomeProdutoContemMarca(nomeProduto: string, marca?: string | null): boolean {
  const termo = marca?.trim() ?? ""
  if (!termo) return true
  if (nomeProduto.toLocaleLowerCase("pt-BR").includes(termo.toLocaleLowerCase("pt-BR"))) {
    return true
  }
  const termoNormalizado = normalizarNomeDaNota(termo)
  if (!termoNormalizado) return false
  return normalizarNomeDaNota(nomeProduto).includes(termoNormalizado)
}

export function celulaComProduto(
  fonte: FonteCatalogoComparativo,
  produto: ProdutoCatalogoComparativo,
  unidade: UnidadeBase,
  status: "CONFIRMADO" | "PENDENTE",
  falhaEsconde: boolean,
): CelulaMercadoComparativo {
  const normalizada = produto.precoCentavos
    ? normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, unidade, {
        tamanhoPagina: produto.tamanhoTexto,
      })
    : null
  const comparavel = Boolean(
    produto.comparavel && normalizada?.comparavel && normalizada.precoPorUnidadeBaseCentavos !== null,
  )
  const semDadosDoProduto = !produto.coletadoEm || !produto.precoCentavos
  const semDadosDesde =
    semDadosDoProduto && falhaEsconde
      ? (dataIsoComparativo(fonte.ultimaFalhaEm) ?? semDadosDesdeDe(fonte))
      : semDadosDoProduto
        ? semDadosDesdeDe(fonte)
        : null
  const aviso =
    semDadosDoProduto || falhaEsconde
      ? (fonte.ultimoErro ?? (comparavel ? null : "não comparável"))
      : status !== "CONFIRMADO"
        ? `Sugestão: ${produto.nome}. Confirme na aba Ligações.`
        : comparavel
          ? null
          : "não comparável"
  return {
    fonteId: fonte.id,
    codigo: fonte.codigo,
    nome: fonte.nome,
    status,
    produtoId: produto.id,
    produtoNome: produto.nome,
    url: produto.url,
    comparavel,
    preco: comparavel ? precoExibicaoComparativo(normalizada!.precoPorUnidadeBaseCentavos, unidade) : null,
    precoPorUnidadeBaseCentavos: comparavel ? normalizada!.precoPorUnidadeBaseCentavos : null,
    coletadoEm: dataIsoComparativo(produto.coletadoEm),
    semDadosDesde,
    aviso,
  }
}

export function celulaSemOfertaNaLinha(
  fonte: FonteCatalogoComparativo,
  statusLigacao?: string,
): CelulaMercadoComparativo {
  return {
    fonteId: fonte.id,
    codigo: fonte.codigo,
    nome: fonte.nome,
    status: statusLigacao === "NAO_VENDIDO" ? "NAO_VENDIDO" : "SEM_OFERTA",
    comparavel: false,
    preco: null,
    precoPorUnidadeBaseCentavos: null,
    coletadoEm: null,
    semDadosDesde: null,
    aviso: null,
  }
}

export function chaveBaseDoProduto(produto: ProdutoCatalogoComparativo, unidade: UnidadeBase): string {
  const nomeChave = normalizarNomeDaNota(produto.nome) || produto.id
  const normalizada = produto.precoCentavos
    ? normalizarOfertaDeMercado(produto.precoCentavos, produto.nome, unidade, {
        tamanhoPagina: produto.tamanhoTexto,
      })
    : null
  const qtde = normalizada?.quantidadeBase ?? (produto.quantidadeBase !== null ? Number(produto.quantidadeBase) : "")
  const unid = normalizada?.unidadeBase ?? produto.unidadeBase ?? ""
  return `${nomeChave}:${qtde}:${unid}`
}
