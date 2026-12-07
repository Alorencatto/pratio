import {
  fatorParaBase,
  unidadeBaseDe,
  type UnidadeBase,
  type UnidadeDeEntrada,
} from "@/lib/domain/conversao-unidades"
import {
  corresponderInsumoDaNota,
  normalizarNomeDaNota,
} from "@/lib/domain/correspondencia-de-insumo"

export { normalizarNomeDaNota }

/**
 * Sugere o insumo ativo com maior correspondência (apelido ou fuzzy de nome).
 * Wrapper fino sobre `corresponderInsumoDaNota` (ADR 0083).
 */
export function sugerirInsumoDaNota(
  descricao: string,
  insumos: readonly { id: string; nome: string }[],
): { id: string; nome: string } | null {
  const resultado = corresponderInsumoDaNota(descricao, insumos)
  return resultado ? { id: resultado.id, nome: resultado.nome } : null
}

export function familiasCompativeis(a: UnidadeDeEntrada, b: UnidadeBase | UnidadeDeEntrada): boolean {
  const baseB = b === "G" || b === "ML" || b === "UN" ? b : unidadeBaseDe(b)
  return unidadeBaseDe(a) === baseB
}

/**
 * Converte a quantidade lida na nota para a unidade base do insumo (até 3 casas).
 * Retorna null quando a família (massa/volume/unidade) não bate.
 */
export function quantidadeNaBaseDaNota(
  quantidade: number,
  unidadeNota: UnidadeDeEntrada,
  unidadeBaseInsumo: UnidadeBase,
): string | null {
  if (!Number.isFinite(quantidade) || quantidade <= 0) return null
  if (unidadeBaseDe(unidadeNota) !== unidadeBaseInsumo) return null
  const naBase = Math.round(quantidade * fatorParaBase(unidadeNota) * 1000) / 1000
  if (unidadeBaseInsumo === "UN" && !Number.isInteger(naBase)) return null
  return naBase.toFixed(3)
}

/** Preço da embalagem em centavos a partir do valor total pago e da quantidade na base. */
export function precoEmbalagemDaNota(
  precoTotalCentavos: number,
  quantidadeNaBase: number,
  embalagemQtdeNaBase: number,
): number | null {
  if (
    !Number.isFinite(precoTotalCentavos)
    || precoTotalCentavos < 1
    || !Number.isFinite(quantidadeNaBase)
    || quantidadeNaBase <= 0
    || !Number.isFinite(embalagemQtdeNaBase)
    || embalagemQtdeNaBase <= 0
  ) {
    return null
  }
  const custoUnitario = precoTotalCentavos / quantidadeNaBase
  const preco = Math.round(custoUnitario * embalagemQtdeNaBase)
  if (preco < 1 || preco > 100_000_000) return null
  return preco
}

export function sugerirFornecedorDaNota(
  nomeEstabelecimento: string | null | undefined,
  fornecedores: readonly { id: string; nome: string }[],
): string | null {
  if (!nomeEstabelecimento?.trim()) return null
  const alvo = normalizarNomeDaNota(nomeEstabelecimento)
  const exato = fornecedores.find((f) => normalizarNomeDaNota(f.nome) === alvo)
  if (exato) return exato.id
  const parcial = fornecedores.find((f) => {
    const nome = normalizarNomeDaNota(f.nome)
    return nome.includes(alvo) || alvo.includes(nome)
  })
  return parcial?.id ?? null
}
