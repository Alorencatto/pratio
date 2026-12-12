/** Converte reais (decimal do iFood) para centavos com ROUND_HALF_UP. */
export function reaisParaCentavos(valor: number | string | null | undefined): number {
  if (valor === null || valor === undefined || valor === "") return 0
  const n = typeof valor === "number" ? valor : Number(String(valor).replace(",", "."))
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100 + Number.EPSILON)
}
