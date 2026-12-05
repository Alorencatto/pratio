const RETENCAO_TEXTO_MS = 90 * 24 * 60 * 60 * 1000

export function limiteDeRetencaoDoTexto(agora = Date.now()) {
  return new Date(agora - RETENCAO_TEXTO_MS)
}

export function textoAuditavel(texto: string | null, ocorreuEm: Date, agora = Date.now()) {
  if (ocorreuEm <= limiteDeRetencaoDoTexto(agora)) return null
  if (texto && /(?:^|\s)\/start(?:@\w+)?\s+\S/i.test(texto)) return null
  return texto
}
