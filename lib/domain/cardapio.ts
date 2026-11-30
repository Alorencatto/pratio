import { TZDate } from "@date-fns/tz"
import type { TipoCardapio } from "@/lib/generated/prisma/enums"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "./datas"

export function datasDoPeriodo(inicio: string, fim: string): ISODateString[] {
  const primeiro = paraDataDoBanco(inicio as ISODateString)
  const ultimo = paraDataDoBanco(fim as ISODateString)
  const datas: ISODateString[] = []
  for (let data = primeiro; data <= ultimo; data = new Date(data.getTime() + 86_400_000)) {
    if (datas.length === 31) break
    datas.push(daDataDoBanco(data))
  }
  return datas
}

export function dataAplicavel(itemData: Date | null, dataEntrega: string): boolean {
  return itemData === null || daDataDoBanco(itemData) === dataEntrega
}

export function horaLocalParaInstante(valor: string, timezone: string): Date {
  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor)
  if (!correspondencia) throw new Error("Data e hora inválidas.")
  return new Date(new TZDate(
    Number(correspondencia[1]), Number(correspondencia[2]) - 1, Number(correspondencia[3]),
    Number(correspondencia[4]), Number(correspondencia[5]), 0, timezone,
  ).getTime())
}

export function prazoLimite(dataEntrega: string, negocio: { timezone: string; horarioCorte: string | null; antecedenciaMinimaHoras: number }, cardapio: { corteEm: Date | null }): Date {
  const limites: Date[] = []
  if (cardapio.corteEm) limites.push(cardapio.corteEm)
  if (negocio.horarioCorte) {
    const anterior = paraDataDoBanco(dataEntrega as ISODateString)
    anterior.setUTCDate(anterior.getUTCDate() - 1)
    limites.push(horaLocalParaInstante(`${daDataDoBanco(anterior)}T${negocio.horarioCorte}`, negocio.timezone))
  }
  const [ano, mes, dia] = dataEntrega.split("-").map(Number)
  limites.push(new Date(new TZDate(ano!, mes! - 1, dia!, 0, 0, negocio.timezone).getTime() - negocio.antecedenciaMinimaHoras * 3_600_000))
  return new Date(Math.min(...limites.map((limite) => limite.getTime())))
}

export function podePublicar(tipo: TipoCardapio, itens: number, dataInicio: string, dataFim: string, timezone: string, agora = new Date()): boolean {
  if (itens === 0 || dataFim < dataInicio) return false
  const hoje = hojeNoFuso(timezone, agora)
  const quantidadeDias = datasDoPeriodo(dataInicio, dataFim).length
  return dataFim >= hoje && quantidadeDias <= 31 && (tipo !== "DIA" || quantidadeDias === 1) && (tipo !== "SEMANA" || quantidadeDias <= 7)
}
