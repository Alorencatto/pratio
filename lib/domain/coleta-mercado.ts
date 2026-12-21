import { INTERVALO_ATUALIZACAO_MANUAL_MS, INTERVALO_MINIMO_COLETA_MS } from "@/lib/integrations/mercados/tipos"

export type AcaoDaColeta = "continuar" | "iniciar" | "pular"

/** Decide se o cron diário retoma, inicia o ciclo semanal ou não faz nada. */
export function decidirAcaoDaColeta(entrada: {
  temColetaEmAndamento: boolean
  ultimaColetaOkEm: Date | null
  agora?: Date
}): AcaoDaColeta {
  if (entrada.temColetaEmAndamento) return "continuar"
  const agora = entrada.agora ?? new Date()
  if (!entrada.ultimaColetaOkEm) return "iniciar"
  if (agora.getTime() - entrada.ultimaColetaOkEm.getTime() >= INTERVALO_MINIMO_COLETA_MS) return "iniciar"
  return "pular"
}

export function atualizacaoManualPermitida(ultimaManualEm: Date | null, agora = new Date()): boolean {
  if (!ultimaManualEm) return true
  return agora.getTime() - ultimaManualEm.getTime() >= INTERVALO_ATUALIZACAO_MANUAL_MS
}
