export const LIMITE_PORCOES_POR_EMBALAGEM = 10_000

export type MotivoSemCalculoDePorcoes =
  | "PESO_AUSENTE"
  | "PORCAO_AUSENTE"
  | "UNIDADE_AUSENTE"
  | "UNIDADE_NAO_SUPORTADA"
  | "RESULTADO_INVALIDO"
  | "LIMITE_EXCEDIDO"

export interface CalculoDePorcoes {
  valor: number | null
  motivo: MotivoSemCalculoDePorcoes | null
}

interface EntradaDePorcoes {
  pesoLiquidoG?: number | null
  porcaoQuantidade?: number | null
  porcaoUnidade?: "G" | "ML" | "UN" | null
}

function positivo(valor: number | null | undefined): valor is number {
  return typeof valor === "number" && Number.isFinite(valor) && valor > 0
}

/** Regra A (#162): arredonda para uma casa decimal, como a nutricionista pediu. */
function arredondarParaUmaCasa(valor: number) {
  return Math.round((valor + Number.EPSILON) * 10) / 10
}

/**
 * Calcula porções por embalagem a partir do peso líquido e da porção.
 * Só divide quando a porção está em gramas: o peso líquido do produto é em g.
 */
export function calcularPorcoesPorEmbalagem(entrada: EntradaDePorcoes): CalculoDePorcoes {
  if (!positivo(entrada.pesoLiquidoG)) return { valor: null, motivo: "PESO_AUSENTE" }
  if (entrada.porcaoUnidade === null || entrada.porcaoUnidade === undefined) return { valor: null, motivo: "UNIDADE_AUSENTE" }
  if (entrada.porcaoUnidade !== "G") return { valor: null, motivo: "UNIDADE_NAO_SUPORTADA" }
  if (!positivo(entrada.porcaoQuantidade)) return { valor: null, motivo: "PORCAO_AUSENTE" }

  const bruto = entrada.pesoLiquidoG / entrada.porcaoQuantidade
  if (!Number.isFinite(bruto) || bruto <= 0) return { valor: null, motivo: "RESULTADO_INVALIDO" }

  const valor = arredondarParaUmaCasa(bruto)
  if (valor <= 0) return { valor: null, motivo: "RESULTADO_INVALIDO" }
  if (valor > LIMITE_PORCOES_POR_EMBALAGEM) return { valor: null, motivo: "LIMITE_EXCEDIDO" }
  return { valor, motivo: null }
}

/** Regra reversa (#162): sugere a porção a partir do peso líquido e das porções. */
export function sugerirPorcao(entrada: {
  pesoLiquidoG?: number | null
  porcoesPorEmbalagem?: number | null
  porcaoUnidade?: "G" | "ML" | "UN" | null
}): number | null {
  if (!positivo(entrada.pesoLiquidoG) || !positivo(entrada.porcoesPorEmbalagem)) return null
  if (entrada.porcaoUnidade !== null && entrada.porcaoUnidade !== undefined && entrada.porcaoUnidade !== "G") return null
  const valor = arredondarParaUmaCasa(entrada.pesoLiquidoG / entrada.porcoesPorEmbalagem)
  return Number.isFinite(valor) && valor > 0 ? valor : null
}

/**
 * Sem coluna nova (#162): o valor é manual quando difere do cálculo atual.
 * Se um ajuste manual coincidir com o cálculo, ele volta a ser automático.
 */
export function porcoesForamAjustadasManualmente(
  valorSalvo: number | null | undefined,
  valorCalculado: number | null | undefined,
) {
  if (!positivo(valorSalvo)) return false
  if (!positivo(valorCalculado)) return true
  return Math.abs(valorSalvo - valorCalculado) > 0.001
}
