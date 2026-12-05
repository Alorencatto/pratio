import { somarDias, type ISODateString } from "@/lib/domain/datas"
import { SEM_CATEGORIA } from "@/lib/domain/lista-compras-texto"
import { intervaloDaSemana } from "@/lib/domain/pendencias-nutricionais"

/** Item mínimo para separar faltantes e cobertos (RF-503 / #144). */
export type NecessidadeParaSeparar = {
  embalagens: number
  categoria: string | null
}

/** Faltantes = embalagens a comprar; cobertos = já no estoque (cálculo atual, sem recalcular). */
export function separarNecessidadesDeCompra<T extends NecessidadeParaSeparar>(necessidades: readonly T[]) {
  const faltantes: T[] = []
  const cobertos: T[] = []
  for (const item of necessidades) {
    if (item.embalagens > 0) faltantes.push(item)
    else cobertos.push(item)
  }
  return { faltantes, cobertos }
}

export type AtalhoDePeriodo = "hoje" | "amanha" | "semana" | "personalizado"

/** Qual atalho corresponde ao período atual (para SegmentedControl e URL). */
export function atalhoDoPeriodo(
  periodo: { de: ISODateString; ate: ISODateString },
  hoje: ISODateString,
): AtalhoDePeriodo {
  if (periodo.de === hoje && periodo.ate === hoje) return "hoje"
  const amanha = somarDias(hoje, 1)
  if (periodo.de === amanha && periodo.ate === amanha) return "amanha"
  const semana = intervaloDaSemana(hoje)
  if (periodo.de === semana.inicio && periodo.ate === semana.fim) return "semana"
  return "personalizado"
}

/** Datas do atalho escolhido. */
export function periodoDoAtalho(
  atalho: Exclude<AtalhoDePeriodo, "personalizado">,
  hoje: ISODateString,
): { de: ISODateString; ate: ISODateString } {
  if (atalho === "hoje") return { de: hoje, ate: hoje }
  if (atalho === "amanha") {
    const amanha = somarDias(hoje, 1)
    return { de: amanha, ate: amanha }
  }
  const semana = intervaloDaSemana(hoje)
  return { de: semana.inicio, ate: semana.fim }
}

/**
 * Cabeçalho curto da Produção (#144).
 * Ex.: "Produção da semana · 8 unidades em 5 pedidos".
 */
export function tituloCurtoDaProducao(
  periodo: { de: ISODateString; ate: ISODateString },
  hoje: ISODateString,
  resumo: { unidades: number; pedidos: number },
): string {
  const unidades = resumo.unidades === 1 ? "1 unidade" : `${resumo.unidades} unidades`
  const pedidos = resumo.pedidos === 1 ? "1 pedido" : `${resumo.pedidos} pedidos`
  const corpo = `${unidades} em ${pedidos}`
  const atalho = atalhoDoPeriodo(periodo, hoje)
  if (atalho === "hoje") return `Produção de hoje · ${corpo}`
  if (atalho === "amanha") return `Produção de amanhã · ${corpo}`
  if (atalho === "semana") return `Produção da semana · ${corpo}`
  return `Produção · ${corpo}`
}

/** Chave de categoria para agrupamento na tabela (mesma regra de `agruparPorCategoria`). */
export function chaveDaCategoria(categoria: string | null): string {
  return categoria ?? SEM_CATEGORIA
}
