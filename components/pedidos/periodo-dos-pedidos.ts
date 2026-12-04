import { somarDias, type ISODateString } from "@/lib/domain/datas"
import { LIMITE_PADRAO_LISTA, LIMITE_QUADRO_PEDIDOS } from "@/lib/ui/limites-de-lista"

export const PERIODOS_DE_ATALHO = ["hoje", "amanha", "semana", "todos"] as const
export type PeriodoDeAtalho = (typeof PERIODOS_DE_ATALHO)[number]
export type PeriodoDosPedidos = PeriodoDeAtalho | "personalizado"
export type VisaoDePedidos = "kanban" | "lista"

const PERIODOS = new Set<string>(PERIODOS_DE_ATALHO)

export function periodoDaConsulta(consulta: {
  periodo?: string | null
  de?: string | null
  ate?: string | null
}): PeriodoDosPedidos {
  if (consulta.periodo && PERIODOS.has(consulta.periodo)) return consulta.periodo as PeriodoDeAtalho
  if (consulta.de || consulta.ate) return "personalizado"
  return "semana"
}

export function intervaloDoPeriodo(
  periodo: PeriodoDosPedidos,
  hoje: ISODateString,
  de?: string | null,
  ate?: string | null,
): { de?: ISODateString; ate?: ISODateString } {
  if (periodo === "todos") return {}
  if (periodo === "amanha") {
    const dia = somarDias(hoje, 1)
    return { de: dia, ate: dia }
  }
  if (periodo === "semana") return { de: hoje, ate: somarDias(hoje, 6) }
  if (periodo === "personalizado") {
    return { ...(de ? { de: de as ISODateString } : {}), ...(ate ? { ate: ate as ISODateString } : {}) }
  }
  return { de: hoje, ate: hoje }
}

/** Mesma leitura no servidor e no cliente, para a primeira página não piscar outro conjunto. */
export function consultaEfetiva(
  consulta: { periodo?: string | null; de?: string | null; ate?: string | null; visao?: string | null },
  hoje: ISODateString,
) {
  const periodo = periodoDaConsulta(consulta)
  const visao: VisaoDePedidos = consulta.visao === "lista" ? "lista" : "kanban"
  return {
    periodo,
    visao,
    limite: visao === "lista" ? LIMITE_PADRAO_LISTA : LIMITE_QUADRO_PEDIDOS,
    ...intervaloDoPeriodo(periodo, hoje, consulta.de, consulta.ate),
  }
}
