import Decimal from "decimal.js"
import { somarDias, type ISODateString } from "./datas"

interface LoteDisponivel {
  id: string
  validade: string | null
  criadoEm: Date
  quantidade: string
}

export function alocarBaixa(lotes: LoteDisponivel[], quantidade: string, hoje?: string) {
  const ordenados = lotes.filter((lote) => !hoje || !lote.validade || lote.validade >= hoje)
    .sort((a, b) => Number(!a.validade) - Number(!b.validade) || (a.validade ?? "").localeCompare(b.validade ?? "")
      || a.criadoEm.getTime() - b.criadoEm.getTime() || a.id.localeCompare(b.id))
  let restante = new Decimal(quantidade)
  const baixas: { id: string; quantidade: Decimal }[] = []
  for (const lote of ordenados) {
    if (restante.isZero()) break
    const baixa = Decimal.min(restante, lote.quantidade)
    if (!baixa.gt(0)) continue
    baixas.push({ id: lote.id, quantidade: baixa })
    restante = restante.minus(baixa)
  }
  return restante.isZero() ? baixas : null
}

export function alertaDeValidade(validade: ISODateString, hoje: ISODateString) {
  if (validade < hoje) return "vencidos"
  if (validade <= somarDias(hoje, 7)) return "vencendo"
  return null
}
