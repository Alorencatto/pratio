/**
 * Texto e formatação da lista de compras (RF-508). Funções puras sobre a lista JÁ projetada por papel
 * (D50): se o papel não vê custo, os campos de custo nem existem na entrada e, portanto, nunca saem
 * no texto nem no PDF.
 */

export type UnidadeDaLista = "G" | "ML" | "UN"

export interface ItemParaExportar {
  nome: string
  categoria: string | null
  /** Retrato congelado do fornecedor padrão na geração da lista. */
  fornecedor?: string | null
  unidade: UnidadeDaLista
  quantidadeNecessaria: number
  quantidadeAComprar?: number
  embalagem: { quantidade: number; precoCentavos?: number }
  embalagens: number
  comprado: boolean
  custoEstimadoCentavos?: number
}

export interface ListaParaExportar {
  titulo: string
  versao: number
  periodo: { de: string; ate: string }
  incluirPendentes: boolean
  geradaEm: string
  itens: readonly ItemParaExportar[]
  custoEstimadoCentavos?: number
}

const numeroInteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 })
const numeroAteDuasCasas = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 })
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

export const dataBrasileira = (iso: string): string => iso.split("-").reverse().join("/")

export function dinheiro(centavos: number): string {
  return moeda.format(centavos / 100).replace(/\u00a0/g, " ")
}

/** Só exibição: g/ml/un em inteiro (ceil); kg/L com até 2 casas. O cálculo continua em Decimal. */
export function formatarQuantidade(valor: number, unidade: UnidadeDaLista): string {
  if (unidade === "G") {
    if (valor >= 1000) return `${numeroAteDuasCasas.format(valor / 1000)} kg`
    return `${numeroInteiro.format(Math.ceil(valor))} g`
  }
  if (unidade === "ML") {
    if (valor >= 1000) return `${numeroAteDuasCasas.format(valor / 1000)} L`
    return `${numeroInteiro.format(Math.ceil(valor))} ml`
  }
  return `${numeroInteiro.format(Math.ceil(valor))} un`
}

export function descreverEmbalagens(item: Pick<ItemParaExportar, "embalagens" | "embalagem" | "unidade">): string {
  if (item.embalagens === 0) return "Coberto pelo estoque"
  const rotulo = item.embalagens === 1 ? "embalagem" : "embalagens"
  return `${numeroInteiro.format(item.embalagens)} ${rotulo} de ${formatarQuantidade(item.embalagem.quantidade, item.unidade)}`
}

export function descreverAbatimento(item: {
  quantidadeEmEstoque: number
  quantidadeAComprar: number
  unidade: UnidadeDaLista
}): string | undefined {
  if (item.quantidadeEmEstoque === 0) return undefined
  return `Estoque: ${formatarQuantidade(item.quantidadeEmEstoque, item.unidade)} · Falta: ${formatarQuantidade(item.quantidadeAComprar, item.unidade)}`
}

export function descreverPeriodo(lista: Pick<ListaParaExportar, "periodo">): string {
  const { de, ate } = lista.periodo
  return de === ate ? dataBrasileira(de) : `${dataBrasileira(de)} a ${dataBrasileira(ate)}`
}

export function descreverPendentes(lista: Pick<ListaParaExportar, "incluirPendentes">): string {
  return lista.incluirPendentes ? "Pedidos pendentes: incluídos" : "Pedidos pendentes: não incluídos"
}

export const SEM_CATEGORIA = "Sem categoria"
export const SEM_FORNECEDOR = "Sem fornecedor"

export type AgrupamentoDaLista = "categoria" | "fornecedor"

type ItemAgrupavel = {
  nome: string
  categoria: string | null
  fornecedor?: string | null
  fornecedorPadrao?: string | null
}

function nomeDoFornecedor(item: Pick<ItemAgrupavel, "fornecedor" | "fornecedorPadrao">): string | null {
  const nome = item.fornecedor ?? item.fornecedorPadrao
  return nome && nome.trim() ? nome : null
}

/** Agrupa mantendo a ordem de entrada (a lista já vem ordenada por categoria e nome). */
export function agruparPorCategoria<T extends { categoria: string | null }>(itens: readonly T[]): { categoria: string; itens: T[] }[] {
  const grupos = new Map<string, T[]>()
  for (const item of itens) {
    const chave = item.categoria ?? SEM_CATEGORIA
    grupos.set(chave, [...(grupos.get(chave) ?? []), item])
  }
  return [...grupos].map(([categoria, itensDoGrupo]) => ({ categoria, itens: itensDoGrupo }))
}

/**
 * Agrupa pelo retrato congelado do fornecedor. Nomes em ordem alfabética; itens sem fornecedor
 * ficam no grupo `Sem fornecedor`, sempre ao final. Dentro do grupo, ordena pelo nome do insumo.
 */
export function agruparPorFornecedor<T extends ItemAgrupavel>(itens: readonly T[]): { fornecedor: string; itens: T[] }[] {
  const grupos = new Map<string, T[]>()
  for (const item of itens) {
    const chave = nomeDoFornecedor(item) ?? SEM_FORNECEDOR
    grupos.set(chave, [...(grupos.get(chave) ?? []), item])
  }
  return [...grupos]
    .map(([fornecedor, itensDoGrupo]) => ({
      fornecedor,
      itens: [...itensDoGrupo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }))
    .sort((a, b) => {
      if (a.fornecedor === SEM_FORNECEDOR) return 1
      if (b.fornecedor === SEM_FORNECEDOR) return -1
      return a.fornecedor.localeCompare(b.fornecedor, "pt-BR")
    })
}

/** Grupos da lista para tela, texto e PDF, no agrupamento escolhido. */
export function agruparItensDaLista<T extends ItemAgrupavel>(
  itens: readonly T[],
  agrupamento: AgrupamentoDaLista = "categoria",
): { titulo: string; itens: T[] }[] {
  if (agrupamento === "fornecedor") {
    return agruparPorFornecedor(itens).map((grupo) => ({ titulo: grupo.fornecedor, itens: grupo.itens }))
  }
  return agruparPorCategoria(itens).map((grupo) => ({ titulo: grupo.categoria, itens: grupo.itens }))
}

/** Texto pronto para copiar ou enviar pelo WhatsApp (compartilhamento assistido, sem envio automático). */
export function montarTextoDaLista(lista: ListaParaExportar, agrupamento: AgrupamentoDaLista = "categoria"): string {
  const linhas: string[] = [
    `*${lista.titulo}*`,
    `Período: ${descreverPeriodo(lista)} · versão ${lista.versao}`,
    descreverPendentes(lista),
    "",
  ]
  for (const grupo of agruparItensDaLista(lista.itens, agrupamento)) {
    linhas.push(`*${grupo.titulo}*`)
    for (const item of grupo.itens) {
      const custo = item.custoEstimadoCentavos === undefined ? "" : ` · ${dinheiro(item.custoEstimadoCentavos)}`
      linhas.push(
        `${item.comprado ? "[x]" : "[ ]"} ${item.nome}: ${formatarQuantidade(item.quantidadeAComprar ?? item.quantidadeNecessaria, item.unidade)} (${descreverEmbalagens(item)})${custo}`,
      )
    }
    linhas.push("")
  }
  const comprados = lista.itens.filter((item) => item.comprado).length
  linhas.push(lista.itens.length ? `${comprados} de ${lista.itens.length} itens comprados` : "O estoque cobre todos os insumos desta lista.")
  if (lista.custoEstimadoCentavos !== undefined) linhas.push(`Custo estimado: ${dinheiro(lista.custoEstimadoCentavos)}`)
  return linhas.join("\n")
}
