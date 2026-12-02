import { somarDias, type ISODateString } from "@/lib/domain/datas"

export interface PendenciaOrdenavel {
  naSemana: boolean
  estado: "DESATUALIZADO" | "INCOMPLETO"
}

export function intervaloDaSemana(hoje: ISODateString): { inicio: ISODateString; fim: ISODateString } {
  const [ano, mes, dia] = hoje.split("-").map(Number)
  const semana = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
  const distancia = semana === 0 ? 6 : semana - 1
  const inicio = somarDias(hoje, -distancia)
  return { inicio, fim: somarDias(inicio, 6) }
}

export function cardapioCobreSemana(inicioCardapio: ISODateString, fimCardapio: ISODateString, inicioSemana: ISODateString, fimSemana: ISODateString) {
  return inicioCardapio <= fimSemana && fimCardapio >= inicioSemana
}

export function ordenarPendencias<T extends PendenciaOrdenavel>(itens: readonly T[]): T[] {
  const peso = (item: PendenciaOrdenavel) => (item.naSemana ? 0 : 2) + (item.estado === "DESATUALIZADO" ? 0 : 1)
  return [...itens].sort((a, b) => peso(a) - peso(b) || 0)
}
