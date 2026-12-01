import DecimalJs from "decimal.js"

/** Aritmética decimal exata para produção e compras (seção 10): 40 dígitos, arredondamento "meio para cima". */
const Aritmetica = DecimalJs.clone({ precision: 40, rounding: DecimalJs.ROUND_HALF_UP })

export type Decimal = DecimalJs
/** Aceita número, texto, `Decimal` do Prisma ou qualquer objeto com `toString()` numérico. */
export type EntradaDecimal = string | number | { toString(): string }

/**
 * Converte a entrada em `Decimal`. Números passam pelo texto (`String(0.1)` = "0.1"), nunca por
 * operações de ponto flutuante. Lança erro em português se o valor não for finito.
 */
export function paraDecimal(valor: EntradaDecimal, nome: string): Decimal {
  const texto = typeof valor === "number" ? String(valor) : valor.toString()
  let convertido: Decimal
  try {
    convertido = new Aritmetica(texto.trim())
  } catch {
    throw new Error(`${nome} precisa ser um número válido.`)
  }
  if (!convertido.isFinite()) throw new Error(`${nome} precisa ser um número válido.`)
  return convertido
}

export function zero(): Decimal {
  return new Aritmetica(0)
}

/** Arredonda para `casas` casas decimais (meio para cima), como `Decimal(12,3)` do banco. */
export function arredondar(valor: Decimal, casas: number): Decimal {
  return valor.toDecimalPlaces(casas, DecimalJs.ROUND_HALF_UP)
}
