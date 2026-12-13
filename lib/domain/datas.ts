import { TZDate } from "@date-fns/tz"
export type ISODateString = `${number}-${number}-${number}`
export function hojeNoFuso(timezone: string, agora = new Date()): ISODateString {
  const d = new TZDate(agora, timezone)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` as ISODateString
}
export function ehDataValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [a, m, d] = iso.split("-").map(Number), date = new Date(Date.UTC(a, m - 1, d))
  return date.getUTCFullYear() === a && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}
export function paraDataDoBanco(iso: ISODateString): Date { const [a, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(a, m - 1, d)) }
export function daDataDoBanco(data: Date): ISODateString { return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}-${String(data.getUTCDate()).padStart(2, "0")}` as ISODateString }
export function somarDias(iso: ISODateString, dias: number): ISODateString {
  const base = paraDataDoBanco(iso)
  base.setUTCDate(base.getUTCDate() + dias)
  return daDataDoBanco(base)
}

/** Meia-noite local do dia civil `iso` no fuso, como instante UTC. */
export function meiaNoiteNoFuso(iso: ISODateString, timezone: string): Date {
  const [ano, mes, dia] = iso.split("-").map(Number) as [number, number, number]
  return new Date(new TZDate(ano, mes - 1, dia, timezone).getTime())
}

/**
 * Intervalo inclusivo `[de, ate]` em datas civis do tenant → instantes UTC
 * (`gte` = 00:00:00.000 local de `de`, `lt` = 00:00 do dia seguinte a `ate`).
 */
export function intervaloCivilNoFuso(
  de: ISODateString,
  ate: ISODateString,
  timezone: string,
): { gte: Date; lt: Date } {
  return {
    gte: meiaNoiteNoFuso(de, timezone),
    lt: meiaNoiteNoFuso(somarDias(ate, 1), timezone),
  }
}

/** Dias civis inclusivos entre `de` e `ate` (mesmo calendário ISO). */
export function diasCivisInclusivos(de: ISODateString, ate: ISODateString): number {
  return Math.round((paraDataDoBanco(ate).getTime() - paraDataDoBanco(de).getTime()) / 86_400_000) + 1
}
