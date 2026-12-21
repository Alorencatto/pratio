import {
  normalizarTextoDeCorrespondencia,
  type ConfiancaCorrespondencia,
} from "@/lib/domain/correspondencia-de-insumo"

export type ProdutoParaSugestao = {
  id: string
  nome: string
}

export type SugestaoProdutoMercado = {
  id: string
  nome: string
  confianca: ConfiancaCorrespondencia
  pontos: number
}

function tokens(texto: string): string[] {
  return normalizarTextoDeCorrespondencia(texto)
    .split(" ")
    .filter((parte) => parte.length >= 2)
}

function confianca(pontos: number, tokensInsumo: number): ConfiancaCorrespondencia {
  if (pontos <= 0) return "BAIXA"
  const coberturaInsumo = pontos / Math.max(tokensInsumo, 1)
  if (coberturaInsumo >= 1 || pontos >= 3) return "ALTA"
  if (coberturaInsumo >= 0.5 || pontos >= 2) return "MEDIA"
  return "BAIXA"
}

/** Sugere produtos do mercado pelo nome do insumo. O usuário confirma depois. */
export function sugerirProdutosParaInsumo(
  nomeInsumo: string,
  produtos: readonly ProdutoParaSugestao[],
  limite = 8,
): SugestaoProdutoMercado[] {
  const doInsumo = tokens(nomeInsumo)
  if (!doInsumo.length) return []
  const nomeNorm = normalizarTextoDeCorrespondencia(nomeInsumo)

  return produtos
    .map((produto) => {
      const doProduto = tokens(produto.nome)
      const pontos = doInsumo.filter((token) => doProduto.includes(token)).length
      const exato = normalizarTextoDeCorrespondencia(produto.nome) === nomeNorm
      return {
        id: produto.id,
        nome: produto.nome,
        pontos: exato ? pontos + 10 : pontos,
        confianca: exato ? ("ALTA" as const) : confianca(pontos, doInsumo.length),
      }
    })
    .filter((item) => item.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome, "pt-BR") || a.id.localeCompare(b.id))
    .slice(0, limite)
}
