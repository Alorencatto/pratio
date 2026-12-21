import { paraUnidadeBase, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"

export type TamanhoPacoteMercado = {
  quantidade: number
  unidade: UnidadeDeEntrada
  quantidadeBase: number
  unidadeBase: UnidadeBase
  texto: string
}

const PADRAO_TAMANHO =
  /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|lt|litro|litros|un|und|unid|unidade|unidades)\b/gi

const UNIDADE_DE: Record<string, UnidadeDeEntrada> = {
  kg: "KG",
  g: "G",
  gr: "G",
  ml: "ML",
  l: "L",
  lt: "L",
  litro: "L",
  litros: "L",
  un: "UN",
  und: "UN",
  unid: "UN",
  unidade: "UN",
  unidades: "UN",
}

function numeroDe(texto: string): number {
  return Number(texto.replace(",", "."))
}

/**
 * Extrai o tamanho do pacote a partir do nome ou da página.
 * Usa a última ocorrência (ex.: "Leite 1L"), para não pegar números de marca.
 */
export function extrairTamanhoDoPacote(texto: string): TamanhoPacoteMercado | null {
  const encontrados = [...texto.matchAll(PADRAO_TAMANHO)]
  const ultimo = encontrados.at(-1)
  if (!ultimo?.[1] || !ultimo[2]) return null
  const quantidade = numeroDe(ultimo[1])
  const unidade = UNIDADE_DE[ultimo[2].toLowerCase()]
  if (!unidade || !Number.isFinite(quantidade) || quantidade <= 0) return null
  const quantidadeBase = paraUnidadeBase(quantidade, unidade)
  const unidadeBase = unidade === "KG" ? "G" : unidade === "L" ? "ML" : unidade
  return { quantidade, unidade, quantidadeBase, unidadeBase, texto: ultimo[0] }
}
