/** Prefixos e trechos que o adaptador não pode pedir. */
export const ROTAS_PROIBIDAS_TENDA = ["/busca?q=", "/busca?q", "?region_id=", "?PS=", "?listaId=", "/login", "/carrinho", "/cadastro"] as const

export const ROTAS_PROIBIDAS_PAGUE_MENOS = ["/search?", "?page=", "?O="] as const

export function urlProibida(url: string, proibidas: readonly string[]): boolean {
  const alvo = url.toLowerCase()
  return proibidas.some((trecho) => alvo.includes(trecho.toLowerCase()))
}

export function garantirUrlPermitida(url: string, proibidas: readonly string[]): void {
  if (urlProibida(url, proibidas)) {
    throw new Error(`URL proibida pelo robots.txt: ${url}`)
  }
}

/** Lê Disallow do robots.txt para User-agent: * (regras simples de prefixo). */
export function disallowsDoRobots(robotsTxt: string): string[] {
  const linhas = robotsTxt.split(/\r?\n/)
  const regras: string[] = []
  let noAsterisco = false
  for (const linha of linhas) {
    const t = linha.trim()
    if (!t || t.startsWith("#")) continue
    const ua = t.match(/^user-agent:\s*(.+)$/i)
    if (ua) {
      noAsterisco = ua[1]?.trim() === "*"
      continue
    }
    if (!noAsterisco) continue
    const disallow = t.match(/^disallow:\s*(.*)$/i)
    if (disallow?.[1]) regras.push(disallow[1].trim())
  }
  return regras
}
