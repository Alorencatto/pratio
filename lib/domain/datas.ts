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
