import {
  normalizarTextoDeCorrespondencia,
  type ConfiancaCorrespondencia,
} from "@/lib/domain/correspondencia-de-insumo"
import { classificarTipoProdutoMercado, tiposDeProdutoCompativeis } from "@/lib/domain/tipo-produto-mercado"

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

export const TOKENS_IGNORADOS_MERCADO = new Set([
  "DE", "DA", "DO", "DAS", "DOS", "EM", "E", "OU", "COM", "SEM", "PARA", "POR", "TIPO",
  "KG", "G", "GR", "MG", "ML", "L", "LT", "LITRO", "LITROS", "UN", "UND", "UNID",
  "UNIDADE", "UNIDADES", "PC", "PCT", "PACOTE", "PACOTES", "CX", "FD", "PACK",
])

export function tokensDeCorrespondencia(texto: string): string[] {
  const vistos = new Set<string>()
  for (const parte of normalizarTextoDeCorrespondencia(texto).split(" ")) {
    if (parte.length < 2 || TOKENS_IGNORADOS_MERCADO.has(parte) || vistos.has(parte)) continue
    vistos.add(parte)
  }
  return [...vistos]
}

function confianca(pontos: number, tokensInsumo: number, cobertura: number): ConfiancaCorrespondencia {
  if (pontos <= 0) return "BAIXA"
  if (cobertura >= 1 || pontos >= 3) return "ALTA"
  if (cobertura >= 0.5 || pontos >= 2) return "MEDIA"
  return "BAIXA"
}

/**
 * Sugere produtos do mercado pelo nome do insumo. O usuário confirma depois.
 * Tipos incompatíveis (ex.: farinha láctea para farinha de trigo) não são sugeridos.
 */
export function sugerirProdutosParaInsumo(
  nomeInsumo: string,
  produtos: readonly ProdutoParaSugestao[],
  limite = 8,
): SugestaoProdutoMercado[] {
  const doInsumo = tokensDeCorrespondencia(nomeInsumo)
  if (!doInsumo.length) return []
  const nomeNorm = normalizarTextoDeCorrespondencia(nomeInsumo)
  const tipoInsumo = classificarTipoProdutoMercado(nomeInsumo)

  return produtos
    .map((produto) => {
      const tipoProduto = classificarTipoProdutoMercado(produto.nome)
      if (!tiposDeProdutoCompativeis(tipoInsumo, tipoProduto)) return null
      const doProduto = new Set(tokensDeCorrespondencia(produto.nome))
      const pontos = doInsumo.filter((token) => doProduto.has(token)).length
      if (pontos <= 0) return null
      const exato = normalizarTextoDeCorrespondencia(produto.nome) === nomeNorm
      const cobertura = pontos / doInsumo.length
      return {
        id: produto.id,
        nome: produto.nome,
        pontos: exato ? pontos + 10 : pontos,
        confianca: exato ? ("ALTA" as const) : confianca(pontos, doInsumo.length, cobertura),
      }
    })
    .filter((item): item is SugestaoProdutoMercado => item !== null)
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome, "pt-BR") || a.id.localeCompare(b.id))
    .slice(0, limite)
}
