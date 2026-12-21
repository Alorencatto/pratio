export type EntradaSaudeColetaMercado = {
  ofertasGravadas: number
  urlsProcessadas: number
  falhasDeParser: number
  quantidadeAnterior: number | null
}

export type SaudeColetaMercado =
  | { ok: true }
  | { ok: false; motivo: string }

export const MINIMO_BASE_QUEDA_BRUSCA = 20
export const PROPORCAO_MINIMA_QUEDA_BRUSCA = 0.5
export const PROPORCAO_MAXIMA_FALHAS_PARSER = 0.5
export const MINIMO_FALHAS_PARSER_PARA_ALERTA = 3

/**
 * Detecta sinais de mudança de site ou parser quebrado antes de marcar a fonte como atualizada.
 * Nunca considera sucesso uma coleta sem ofertas nem uma queda brusca frente à coleta anterior.
 */
export function avaliarSaudeDaColeta(entrada: EntradaSaudeColetaMercado): SaudeColetaMercado {
  const { ofertasGravadas, urlsProcessadas, falhasDeParser, quantidadeAnterior } = entrada

  if (urlsProcessadas === 0) {
    return {
      ok: false,
      motivo: "Nenhuma URL de produto foi encontrada; o sitemap ou o menu do mercado pode ter mudado.",
    }
  }
  if (ofertasGravadas === 0) {
    return {
      ok: false,
      motivo: "Nenhuma oferta pública foi lida; a grade pode estar vazia ou o layout do site mudou.",
    }
  }
  if (
    falhasDeParser >= MINIMO_FALHAS_PARSER_PARA_ALERTA
    && falhasDeParser / urlsProcessadas >= PROPORCAO_MAXIMA_FALHAS_PARSER
  ) {
    return {
      ok: false,
      motivo: "Muitas páginas ficaram sem nome ou preço reconhecível; possível mudança de layout do site.",
    }
  }
  if (
    quantidadeAnterior !== null
    && quantidadeAnterior >= MINIMO_BASE_QUEDA_BRUSCA
    && ofertasGravadas < quantidadeAnterior * PROPORCAO_MINIMA_QUEDA_BRUSCA
  ) {
    return {
      ok: false,
      motivo: `Queda brusca de ofertas: ${quantidadeAnterior} na coleta anterior e ${ofertasGravadas} agora; possível mudança de site.`,
    }
  }
  return { ok: true }
}
