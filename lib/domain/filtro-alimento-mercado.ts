import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import { tokensDeCorrespondencia } from "@/lib/domain/sugestao-produto-mercado"
import { classificarTipoProdutoMercado, tiposDeProdutoCompativeis } from "@/lib/domain/tipo-produto-mercado"

const TOKENS_IGNORADOS = new Set([
  "HTTP", "HTTPS", "WWW", "COM", "BR", "HTML", "PHP", "PRODUTO",
])

function tokensDoTexto(texto: string): string[] {
  return tokensDeCorrespondencia(texto.replace(/[^0-9A-Za-zÀ-ÿ]+/g, " "))
    .filter((parte) => parte.length >= 2 && !TOKENS_IGNORADOS.has(parte))
}

/** Lê um arquivo de lista: um alimento por linha, ignorando vazio e comentário. */
export function alimentosDaListaTexto(conteudo: string): string[] {
  return conteudo
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0 && !linha.startsWith("#"))
}

/** Junta nomes sem repetir, preservando a ordem. */
export function unirAlimentos(...grupos: readonly (readonly string[])[]): string[] {
  const vistos = new Set<string>()
  const unidos: string[] = []
  for (const grupo of grupos) {
    for (const bruto of grupo) {
      const nome = bruto.trim()
      if (!nome) continue
      const chave = normalizarTextoDeCorrespondencia(nome)
      if (!chave || vistos.has(chave)) continue
      vistos.add(chave)
      unidos.push(nome)
    }
  }
  return unidos
}

function textoPareceUrl(texto: string): boolean {
  return /^https?:\/\//i.test(texto.trim())
}

function textoLegivelDeUrl(url: string): string {
  try {
    const caminho = decodeURIComponent(new URL(url).pathname)
    return caminho.replace(/[-_/]+/g, " ")
  } catch {
    return url.replace(/[-_/]+/g, " ")
  }
}

/**
 * Verdadeiro quando o texto cobre todos os tokens úteis de pelo menos um alimento pedido
 * e o tipo comercial do produto é compatível com o do alimento.
 */
export function textoCorrespondeAosAlimentos(texto: string, alimentos: readonly string[]): boolean {
  if (!alimentos.length) return true
  const ehUrl = textoPareceUrl(texto)
  const textoBase = ehUrl ? textoLegivelDeUrl(texto) : texto
  const doTexto = new Set(tokensDoTexto(textoBase))
  const tipoProduto = classificarTipoProdutoMercado(textoBase)
  return alimentos.some((alimento) => {
    const pedidos = tokensDoTexto(alimento)
    if (!pedidos.length || !pedidos.every((token) => doTexto.has(token))) return false
    if (!tipoProduto) return true
    const tipoAlimento = classificarTipoProdutoMercado(alimento)
    return tiposDeProdutoCompativeis(tipoAlimento, tipoProduto)
  })
}
