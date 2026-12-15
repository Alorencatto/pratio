/**
 * Rendimento real vs esperado (#204). Domínio puro: média dos últimos N e desvio %.
 */

export const LIMIAR_DESVIO_RENDIMENTO_PADRAO = 10
export const JANELA_RENDIMENTOS = 5

export type RegistroDeRendimento = {
  qtdeEsperada: number
  qtdeReal: number
}

export type ResumoDeRendimentoReal = {
  mediaReal: number
  esperadoFicha: number
  desvioPercentual: number
  amostras: number
  alertaDesvio: boolean
}

/** Média dos últimos `janela` registros (mais recentes primeiro na entrada). */
export function mediaDosUltimosRendimentos(
  registros: readonly RegistroDeRendimento[],
  janela = JANELA_RENDIMENTOS,
): number | null {
  const fatia = registros.slice(0, janela)
  if (fatia.length === 0) return null
  const soma = fatia.reduce((acc, r) => acc + r.qtdeReal, 0)
  return Math.round((soma / fatia.length) * 1000) / 1000
}

/** Desvio percentual da média real em relação ao rendimento da ficha. */
export function desvioPercentualDoRendimento(mediaReal: number, esperadoFicha: number): number {
  if (esperadoFicha <= 0) return 0
  return Math.round((((mediaReal - esperadoFicha) / esperadoFicha) * 100) * 10) / 10
}

export function resumirRendimentoReal(
  registros: readonly RegistroDeRendimento[],
  esperadoFicha: number,
  limiarPercentual = LIMIAR_DESVIO_RENDIMENTO_PADRAO,
  janela = JANELA_RENDIMENTOS,
): ResumoDeRendimentoReal | null {
  const mediaReal = mediaDosUltimosRendimentos(registros, janela)
  if (mediaReal === null) return null
  const desvioPercentual = desvioPercentualDoRendimento(mediaReal, esperadoFicha)
  return {
    mediaReal,
    esperadoFicha,
    desvioPercentual,
    amostras: Math.min(registros.length, janela),
    alertaDesvio: Math.abs(desvioPercentual) >= limiarPercentual,
  }
}
