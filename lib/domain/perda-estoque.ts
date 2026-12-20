/**
 * Perdas com motivo padronizado e relatório de desperdício (#200).
 * Domínio puro: valor = quantidade × custo unitário; sem banco.
 */

import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"
import { formatarPercentual } from "@/lib/domain/rotulos"
import DecimalJs from "decimal.js"

export const MOTIVOS_PADRAO_PERDA = [
  "ERRO_PREPARO",
  "SOBRA_DIA",
  "VENCIDO",
  "ARMAZENAMENTO",
  "OUTRO",
] as const

export type MotivoPadraoPerda = (typeof MOTIVOS_PADRAO_PERDA)[number]

export const ROTULO_MOTIVO_PERDA: Record<MotivoPadraoPerda, string> = {
  ERRO_PREPARO: "Erro de preparo",
  SOBRA_DIA: "Sobra do dia",
  VENCIDO: "Vencido",
  ARMAZENAMENTO: "Armazenamento",
  OUTRO: "Outro",
}

/** Texto livre padrão gravado em `motivo` quando o atalho não informa detalhe. */
export const MOTIVO_TEXTO_PADRAO: Record<MotivoPadraoPerda, string> = {
  ERRO_PREPARO: "Erro de preparo",
  SOBRA_DIA: "Sobra do dia",
  VENCIDO: "Lote vencido",
  ARMAZENAMENTO: "Armazenamento",
  OUTRO: "Perda",
}

export function ehMotivoPadraoPerda(valor: unknown): valor is MotivoPadraoPerda {
  return (MOTIVOS_PADRAO_PERDA as readonly unknown[]).includes(valor)
}

export type LinhaPerdaParaRelatorio = {
  insumoId: string
  nome: string
  quantidade: EntradaDecimal
  custoUnitarioCentavos: EntradaDecimal
  motivoPadrao: MotivoPadraoPerda | null
}

export type RelatorioDePerdas = {
  totalCentavos: number
  percentualSobreCompras: string | null
  porMotivo: { motivo: MotivoPadraoPerda | "SEM_MOTIVO"; rotulo: string; centavos: number }[]
  porItem: { insumoId: string; nome: string; quantidade: number; centavos: number }[]
}

function arredondarCentavos(valor: Decimal): number {
  return valor.toDecimalPlaces(0, DecimalJs.ROUND_HALF_UP).toNumber()
}

/** Consolida perdas do período: total, % sobre compras, por motivo e por item. */
export function montarRelatorioDePerdas(
  linhas: readonly LinhaPerdaParaRelatorio[],
  comprasRecebidasCentavos: number,
): RelatorioDePerdas {
  let total = zero()
  const porMotivoMap = new Map<MotivoPadraoPerda | "SEM_MOTIVO", Decimal>()
  const porItemMap = new Map<string, { nome: string; quantidade: Decimal; centavos: Decimal }>()

  for (const linha of linhas) {
    const q = paraDecimal(linha.quantidade, "Quantidade perdida")
    if (q.lte(0)) continue
    const custo = paraDecimal(linha.custoUnitarioCentavos, "Custo unitário")
    const valor = q.mul(custo)
    total = total.plus(valor)

    const chave = linha.motivoPadrao && ehMotivoPadraoPerda(linha.motivoPadrao)
      ? linha.motivoPadrao
      : "SEM_MOTIVO"
    porMotivoMap.set(chave, (porMotivoMap.get(chave) ?? zero()).plus(valor))

    const item = porItemMap.get(linha.insumoId) ?? {
      nome: linha.nome,
      quantidade: zero(),
      centavos: zero(),
    }
    item.quantidade = item.quantidade.plus(q)
    item.centavos = item.centavos.plus(valor)
    porItemMap.set(linha.insumoId, item)
  }

  const totalCentavos = arredondarCentavos(total)
  const percentualSobreCompras =
    comprasRecebidasCentavos > 0
      ? formatarPercentual((totalCentavos / comprasRecebidasCentavos) * 100, 1)
      : null

  const porMotivo = [...porMotivoMap.entries()]
    .map(([motivo, centavos]) => ({
      motivo,
      rotulo: motivo === "SEM_MOTIVO" ? "Sem motivo padronizado" : ROTULO_MOTIVO_PERDA[motivo],
      centavos: arredondarCentavos(centavos),
    }))
    .sort((a, b) => b.centavos - a.centavos || a.rotulo.localeCompare(b.rotulo, "pt-BR"))

  const porItem = [...porItemMap.entries()]
    .map(([insumoId, item]) => ({
      insumoId,
      nome: item.nome,
      quantidade: item.quantidade.toNumber(),
      centavos: arredondarCentavos(item.centavos),
    }))
    .sort((a, b) => b.centavos - a.centavos || a.nome.localeCompare(b.nome, "pt-BR"))

  return { totalCentavos, percentualSobreCompras, porMotivo, porItem }
}
