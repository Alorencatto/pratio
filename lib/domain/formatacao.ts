const FORMATADOR_MOEDA = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

const UNIDADES_EXIBICAO: Record<string, string> = {
  KCAL: "kcal",
  G: "g",
  KG: "kg",
  ML: "ml",
  L: "L",
  MG: "mg",
  UG: "µg",
  UN: "un",
}

function normalizarNumero(valor: string | number): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null
  const limpo = valor.trim()
  if (!limpo) return null
  const parsed = Number(limpo)
  return Number.isFinite(parsed) ? parsed : null
}

/** Formata valor inteiro em centavos como moeda pt-BR (ex.: 389 -> "R$ 3,89"). */
export function formatarMoeda(centavos: number): string {
  return FORMATADOR_MOEDA.format(centavos / 100)
}

/** Formata número em pt-BR sem zeros decimais desnecessários. */
export function formatarNumero(
  valor: number,
  opcoes?: { min?: number; max?: number; usarAgrupamento?: boolean },
): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: opcoes?.min ?? 0,
    maximumFractionDigits: opcoes?.max ?? 2,
    useGrouping: opcoes?.usarAgrupamento ?? true,
  }).format(valor)
}

/** Formata peso ou volume com unidade em pt-BR (ex.: 1470.588, "G" -> "1.470,59 g"). */
export function formatarPeso(valor: string | number, unidade: string = "g", casasMax = 2): string {
  const numero = normalizarNumero(valor)
  if (numero === null) return "—"
  const simbolo = UNIDADES_EXIBICAO[unidade.toUpperCase()] ?? unidade
  return `${formatarNumero(numero, { min: 0, max: casasMax })} ${simbolo}`
}

/** Formata calorias em pt-BR (ex.: 380 -> "380 kcal", 380.5 -> "380,5 kcal"). */
export function formatarKcal(valor: string | number): string {
  const numero = normalizarNumero(valor)
  if (numero === null) return "—"
  return `${formatarNumero(numero, { min: 0, max: 1 })} kcal`
}

/** Formata valor nutricional com unidade (KCAL, G, MG, UG) em pt-BR. */
export function formatarNutriente(
  valor: string | number | null,
  unidade: "KCAL" | "G" | "MG" | "UG",
): string {
  if (valor === null) return "—"
  if (unidade === "KCAL") return formatarKcal(valor)
  return formatarPeso(valor, unidade, 2)
}

/** Formata percentual em pt-BR (ex.: 96.49 -> "96,49%" ou 40 com 1 casa -> "40,0%"). */
export function formatarPercentualPtBr(
  percentual: number,
  casas?: number | { min?: number; max?: number },
): string {
  const opcoes =
    typeof casas === "number"
      ? { min: casas, max: casas }
      : { min: casas?.min ?? 0, max: casas?.max ?? 2 }
  return `${formatarNumero(percentual, opcoes)}%`
}

/** Formata data ISO (YYYY-MM-DD ou ISO timestamp) para dd/mm/aaaa. */
export function formatarDataBr(iso: string): string {
  const trecho = iso.slice(0, 10)
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trecho)
  if (!partes) return iso
  return `${partes[3]}/${partes[2]}/${partes[1]}`
}
