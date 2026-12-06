import { daDataDoBanco, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"

/** Domínio puro do fechamento financeiro e vigência de custos indiretos (RF-906 / #165). */

export function ehPrimeiroDiaDoMes(iso: ISODateString): boolean {
  return iso.endsWith("-01")
}

/** Último dia do mês civil de `iso` (calendário UTC). */
export function ultimoDiaDoMes(iso: ISODateString): ISODateString {
  const [ano, mes] = iso.split("-").map(Number) as [number, number]
  const proximo = mes === 12 ? Date.UTC(ano + 1, 0, 1) : Date.UTC(ano, mes, 1)
  return daDataDoBanco(new Date(proximo - 86_400_000))
}

export function primeiroDiaDoMes(iso: ISODateString): ISODateString {
  return `${iso.slice(0, 8)}01` as ISODateString
}

export function diasNoMes(iso: ISODateString): number {
  const inicio = paraDataDoBanco(primeiroDiaDoMes(iso)).getTime()
  const fim = paraDataDoBanco(ultimoDiaDoMes(iso)).getTime()
  return Math.round((fim - inicio) / 86_400_000) + 1
}

/** Ao abrir vigência em `novoDesde` (1º do mês), a anterior encerra no dia anterior. */
export function encerrarVigenciaNoDiaAnterior(novoDesde: ISODateString): ISODateString {
  if (!ehPrimeiroDiaDoMes(novoDesde)) {
    throw new Error("A vigência deve começar no primeiro dia do mês.")
  }
  return somarDias(novoDesde, -1)
}

function maxData(a: ISODateString, b: ISODateString): ISODateString {
  return a >= b ? a : b
}

function minData(a: ISODateString, b: ISODateString): ISODateString {
  return a <= b ? a : b
}

/**
 * Rateia o valor mensal pelos dias do período que caem dentro da vigência.
 * Cada mês civil é rateado à parte: dias ∩ (vigência ∩ período) / dias do mês, com Math.round.
 */
export function ratearCustoIndiretoNoPeriodo(entrada: {
  valorMensalCentavos: number
  vigenteDesde: ISODateString
  vigenteAte: ISODateString | null
  periodo: { de: ISODateString; ate: ISODateString }
}): number {
  const { valorMensalCentavos, vigenteDesde, vigenteAte, periodo } = entrada
  if (valorMensalCentavos <= 0) return 0
  if (periodo.de > periodo.ate) return 0

  const inicio = maxData(periodo.de, vigenteDesde)
  const fimVigencia = vigenteAte ?? "9999-12-31"
  const fim = minData(periodo.ate, fimVigencia)
  if (inicio > fim) return 0

  let total = 0
  let cursor = primeiroDiaDoMes(inicio)
  const limite = primeiroDiaDoMes(fim)
  while (cursor <= limite) {
    const mesInicio = cursor
    const mesFim = ultimoDiaDoMes(cursor)
    const trechoDe = maxData(inicio, mesInicio)
    const trechoAte = minData(fim, mesFim)
    if (trechoDe <= trechoAte) {
      const diasTrecho =
        Math.round((paraDataDoBanco(trechoAte).getTime() - paraDataDoBanco(trechoDe).getTime()) / 86_400_000) + 1
      const diasMes = diasNoMes(cursor)
      total += Math.round((valorMensalCentavos * diasTrecho) / diasMes)
    }
    const [ano, mes] = cursor.split("-").map(Number) as [number, number]
    cursor = (mes === 12
      ? `${ano + 1}-01-01`
      : `${ano}-${String(mes + 1).padStart(2, "0")}-01`) as ISODateString
  }
  return total
}

export function calcularFechamento(entrada: {
  receitaLiquidaCentavos: number
  custoDiretoCentavos: number
  custosIndiretosCentavos: number
}) {
  const margemContribuicaoCentavos = entrada.receitaLiquidaCentavos - entrada.custoDiretoCentavos
  return {
    receitaLiquidaCentavos: entrada.receitaLiquidaCentavos,
    custoDiretoCentavos: entrada.custoDiretoCentavos,
    margemContribuicaoCentavos,
    custosIndiretosCentavos: entrada.custosIndiretosCentavos,
    resultadoCentavos: margemContribuicaoCentavos - entrada.custosIndiretosCentavos,
  }
}
