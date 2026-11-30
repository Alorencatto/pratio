/** Só aceita caminhos internos (evita redirecionamento aberto). */
export function destinoSeguro(destino: string | null | undefined, padrao = "/hoje"): string {
  if (!destino || !destino.startsWith("/") || destino.startsWith("//") || destino.includes("\\")) return padrao
  return destino
}
