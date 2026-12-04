import {
  fatorParaBase,
  unidadeBaseDe,
  type UnidadeBase,
  type UnidadeDeEntrada,
} from "@/lib/domain/conversao-unidades"

/** Remove acentos e padroniza o nome para comparação. */
export function normalizarNomeDaNota(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function tokens(nome: string): string[] {
  return normalizarNomeDaNota(nome).split(" ").filter((parte) => parte.length >= 2)
}

/**
 * Sugere o insumo ativo com maior sobreposição de palavras no nome.
 * Empate: o nome mais curto; depois o id estável.
 */
export function sugerirInsumoDaNota(
  descricao: string,
  insumos: readonly { id: string; nome: string }[],
): { id: string; nome: string } | null {
  const palavras = tokens(descricao)
  if (!palavras.length || !insumos.length) return null

  let melhor: { id: string; nome: string; pontos: number } | null = null
  for (const insumo of insumos) {
    const doCadastro = tokens(insumo.nome)
    if (!doCadastro.length) continue
    const pontos = palavras.filter((palavra) => doCadastro.includes(palavra)).length
    if (pontos === 0) continue
    if (
      !melhor
      || pontos > melhor.pontos
      || (pontos === melhor.pontos && insumo.nome.length < melhor.nome.length)
      || (pontos === melhor.pontos && insumo.nome.length === melhor.nome.length && insumo.id < melhor.id)
    ) {
      melhor = { id: insumo.id, nome: insumo.nome, pontos }
    }
  }
  return melhor ? { id: melhor.id, nome: melhor.nome } : null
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
