/** Identificador interno que nunca coincide com um telefone E.164. */
export const PREFIXO_CLIENTE_ANONIMIZADO = "anonimizado:"

export function clienteFoiAnonimizado(telefone: string) {
  return telefone.startsWith(PREFIXO_CLIENTE_ANONIMIZADO)
}
