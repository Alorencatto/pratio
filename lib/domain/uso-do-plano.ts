import { TZDate } from "@date-fns/tz"

export function intervaloDoMesCivil(agora: Date, fuso: string) {
  const local = new TZDate(agora, fuso)
  const ano = local.getFullYear()
  const mes = local.getMonth()
  return {
    gte: new Date(new TZDate(ano, mes, 1, fuso).getTime()),
    lt: new Date(new TZDate(ano, mes + 1, 1, fuso).getTime()),
  }
}

export function estadoDoLimite(usado: number, limite: number | null) {
  const estado = limite === null ? "ILIMITADO"
    : usado >= limite ? "ATINGIDO"
      : usado * 5 >= limite * 4 ? "AVISO" : "NORMAL"
  return { usado, limite, estado }
}

/** Override do admin prevalece; `null` no override mantém o limite do plano (incl. ilimitado). */
export function limiteEfetivo(override: number | null | undefined, doPlano: number | null): number | null {
  return override === undefined || override === null ? doPlano : override
}
