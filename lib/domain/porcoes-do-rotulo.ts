/** RF-1006 / #162: porções por embalagem a partir de peso ÷ porção (só em g). */

export type UnidadeDaPorcao = "G" | "ML" | "UN"

export type ResultadoPorcoes = {
  valor: number | null
  /** Motivo quando não calcula (nunca Infinity/NaN). */
  motivo: string | null
}

function arredondarUmaCasa(valor: number): number {
  return Math.round(valor * 10) / 10
}

export function calcularPorcoesPorEmbalagem(entrada: {
  pesoLiquidoG: number | null | undefined
  porcaoQuantidade: number | null | undefined
  porcaoUnidade: UnidadeDaPorcao | null | undefined
}): ResultadoPorcoes {
  const peso = entrada.pesoLiquidoG
  const porcao = entrada.porcaoQuantidade
  if (peso === null || peso === undefined || !(peso > 0)) {
    return { valor: null, motivo: "Informe o peso líquido." }
  }
  if (porcao === null || porcao === undefined || !(porcao > 0)) {
    return { valor: null, motivo: "Informe a porção." }
  }
  if (entrada.porcaoUnidade === "UN") {
    return { valor: null, motivo: "Porção em unidade (un) não calcula porções por embalagem." }
  }
  if (entrada.porcaoUnidade === "ML") {
    return { valor: null, motivo: "Com porção em ml, informe o volume; no primeiro corte só calculamos com porção em g." }
  }
  if (entrada.porcaoUnidade !== "G") {
    return { valor: null, motivo: "Informe a unidade da porção em g." }
  }
  return { valor: arredondarUmaCasa(peso / porcao), motivo: null }
}

/** Regra reversa: porção = peso ÷ número de porções (só em g). */
export function calcularPorcaoApartirDePorcoes(entrada: {
  pesoLiquidoG: number | null | undefined
  porcoesPorEmbalagem: number | null | undefined
  porcaoUnidade: UnidadeDaPorcao | null | undefined
}): ResultadoPorcoes {
  const peso = entrada.pesoLiquidoG
  const porcoes = entrada.porcoesPorEmbalagem
  if (peso === null || peso === undefined || !(peso > 0)) {
    return { valor: null, motivo: "Informe o peso líquido." }
  }
  if (porcoes === null || porcoes === undefined || !(porcoes > 0)) {
    return { valor: null, motivo: "Informe as porções por embalagem." }
  }
  if (entrada.porcaoUnidade !== null && entrada.porcaoUnidade !== undefined && entrada.porcaoUnidade !== "G") {
    return { valor: null, motivo: "A sugestão reversa só vale com porção em g." }
  }
  return { valor: arredondarUmaCasa(peso / porcoes), motivo: null }
}

/** Automático quando o valor salvo coincide com o cálculo atual (sem coluna no banco). */
export function porcoesEstaoAutomaticas(
  salvo: number | null | undefined,
  calculado: number | null,
): boolean {
  if (calculado === null || calculado === undefined) return false
  if (salvo === null || salvo === undefined) return true
  return Math.abs(salvo - calculado) < 0.05
}
