import { TZDate } from "@date-fns/tz"

import { estadoDoLimite } from "@/lib/domain/uso-do-plano"

export const TIPO_CREDITO_MENSAGEM = "MENSAGEM" as const
export const TIPO_CREDITO_FOTO_NOTA = "FOTO_NOTA" as const

export type TipoCreditoAssistente = typeof TIPO_CREDITO_MENSAGEM | typeof TIPO_CREDITO_FOTO_NOTA

export const PESO_CREDITO_ASSISTENTE: Record<TipoCreditoAssistente, number> = {
  MENSAGEM: 1,
  FOTO_NOTA: 5,
}

export type EstadoCreditoAssistente = "OK" | "QUASE_NO_LIMITE" | "ESGOTADO" | "ILIMITADO"

export function mesCivilNoFuso(agora: Date, fuso: string) {
  const local = new TZDate(agora, fuso)
  const mes = String(local.getMonth() + 1).padStart(2, "0")
  return `${local.getFullYear()}-${mes}`
}

export function inicioDoProximoMesCivil(agora: Date, fuso: string) {
  const local = new TZDate(agora, fuso)
  return new Date(new TZDate(local.getFullYear(), local.getMonth() + 1, 1, fuso).getTime())
}

export function pesoDoTipoDeCredito(tipo: string): number {
  if (tipo === TIPO_CREDITO_FOTO_NOTA) return PESO_CREDITO_ASSISTENTE.FOTO_NOTA
  if (tipo === TIPO_CREDITO_MENSAGEM) return PESO_CREDITO_ASSISTENTE.MENSAGEM
  throw new Error(`Tipo de crédito desconhecido: ${tipo}`)
}

export function limiteEfetivoDeCreditos(limitePlano: number | null, extras: number) {
  if (limitePlano === null) return null
  return limitePlano + Math.max(0, extras)
}

export function estadoDosCreditosAssistente(usado: number, limite: number | null): {
  usado: number
  limite: number | null
  restantes: number | null
  estado: EstadoCreditoAssistente
} {
  const base = estadoDoLimite(usado, limite)
  const estado: EstadoCreditoAssistente = base.estado === "ILIMITADO" ? "ILIMITADO"
    : base.estado === "ATINGIDO" ? "ESGOTADO"
      : base.estado === "AVISO" ? "QUASE_NO_LIMITE"
        : "OK"
  return {
    usado,
    limite,
    restantes: limite === null ? null : Math.max(0, limite - usado),
    estado,
  }
}

export function textoCotaEsgotada(linkPlano: string) {
  return [
    "Você usou todos os créditos do assistente deste mês.",
    "Confirmar e desfazer continuam funcionando.",
    `Para continuar conversando, veja o plano em ${linkPlano}.`,
  ].join(" ")
}

export function textoCotaQuaseNoLimite(usados: number, limite: number) {
  return `Você já usou ${usados} de ${limite} créditos do assistente este mês.`
}

export function textoTetoCustoIaAtingido() {
  return "O limite de custo de IA deste negócio foi atingido. Tente novamente no próximo mês ou fale com o suporte."
}

/** Milionésimos da moeda → centavos (1 centavo = 10_000 microunidades). */
export function centavosDeMicrounidades(microunidades: bigint | number | null | undefined) {
  if (microunidades === null || microunidades === undefined) return 0
  const valor = typeof microunidades === "bigint" ? microunidades : BigInt(Math.trunc(microunidades))
  if (valor <= BigInt(0)) return 0
  return Number(valor / BigInt(10_000))
}
