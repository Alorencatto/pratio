import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"

const TOKENS_IGNORADOS = new Set([
  "KG", "G", "ML", "L", "UN", "UND", "UNID", "PC", "PCT", "CX", "FD", "HTTP", "HTTPS", "WWW", "COM", "BR",
])

function tokensDoTexto(texto: string): string[] {
  return normalizarTextoDeCorrespondencia(texto.replace(/[^0-9A-Za-zÀ-ÿ]+/g, " "))
    .split(" ")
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

/** Verdadeiro quando o texto cobre todos os tokens de pelo menos um alimento pedido. */
export function textoCorrespondeAosAlimentos(texto: string, alimentos: readonly string[]): boolean {
  if (!alimentos.length) return true
  const doTexto = new Set(tokensDoTexto(texto))
  return alimentos.some((alimento) => {
    const pedidos = tokensDoTexto(alimento)
    return pedidos.length > 0 && pedidos.every((token) => doTexto.has(token))
  })
}
