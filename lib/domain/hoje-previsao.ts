import { paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"

const NOMES_DO_DIA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const

export interface DiaDaPrevisao {
  data: ISODateString
  rotuloCurto: string
  nomeDoDia: string
  unidades: number
  maisCheio: boolean
}

export interface PrevisaoDosProximosDias {
  dias: DiaDaPrevisao[]
  fraseMaisCheio: string | null
  vazia: boolean
}

/** Nome do dia da semana em português (calendário UTC da ISODateString). */
export function nomeDoDiaDaSemana(iso: ISODateString): string {
  return NOMES_DO_DIA[paraDataDoBanco(iso).getUTCDay()] ?? iso
}

/**
 * Sete dias a partir de amanhã, com unidades por dia e destaque do mais cheio (#149).
 * Entrada esparsa (só dias com produção) é completada com zeros.
 */
export function montarPrevisaoDosProximosDias(
  hoje: ISODateString,
  previsao: readonly { data: ISODateString; unidades: number }[] | null | undefined,
): PrevisaoDosProximosDias {
  const porData = new Map((previsao ?? []).map((item) => [item.data, item.unidades]))
  const diasBase: Omit<DiaDaPrevisao, "maisCheio">[] = []

  for (let offset = 1; offset <= 7; offset++) {
    const data = somarDias(hoje, offset)
    const nomeDoDia = nomeDoDiaDaSemana(data)
    diasBase.push({
      data,
      rotuloCurto: nomeDoDia.slice(0, 3),
      nomeDoDia,
      unidades: porData.get(data) ?? 0,
    })
  }

  const maximo = Math.max(...diasBase.map((d) => d.unidades), 0)
  const vazia = maximo <= 0
  const dias: DiaDaPrevisao[] = diasBase.map((dia) => ({
    ...dia,
    maisCheio: !vazia && dia.unidades === maximo,
  }))

  const destaque = dias.find((dia) => dia.maisCheio)
  const fraseMaisCheio =
    destaque && !vazia
      ? `${destaque.nomeDoDia} é o dia mais cheio: ${destaque.unidades} ${destaque.unidades === 1 ? "unidade" : "unidades"}`
      : null

  return { dias, fraseMaisCheio, vazia }
}
