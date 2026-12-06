import type { ISODateString } from "@/lib/domain/datas"

/** URLs e regras puras do modo foco de produção (RF-505/803, #150). */

export function urlDoModoFoco(entrada: {
  data: ISODateString
  incluirPendentes: boolean
}): string {
  const consulta = new URLSearchParams({
    data: entrada.data,
    incluirPendentes: String(entrada.incluirPendentes),
  })
  return `/producao/foco?${consulta}`
}

export function hrefVoltarDaProducaoFoco(entrada: {
  data: ISODateString
  incluirPendentes: boolean
}): string {
  const consulta = new URLSearchParams({
    de: entrada.data,
    ate: entrada.data,
    incluirPendentes: String(entrada.incluirPendentes),
  })
  return `/producao?${consulta}`
}

/** −/+ ou "pronto" (preenche o planejado); nunca sai de 0…planejada. */
export function ajustarQuantidadeNoFoco(entrada: {
  atual: number
  planejada: number
  delta: number | "pronto"
}): number {
  if (entrada.delta === "pronto") return Math.max(0, entrada.planejada)
  const proxima = entrada.atual + entrada.delta
  if (proxima < 0) return 0
  if (proxima > entrada.planejada) return entrada.planejada
  return proxima
}
