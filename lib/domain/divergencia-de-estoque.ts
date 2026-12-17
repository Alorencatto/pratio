import { paraDecimal, type Decimal, type EntradaDecimal } from "./decimal"
import type { UnidadeBase } from "./conversao-unidades"

/** Motivo fixo do AJUSTE que registra o consumo sem saldo cadastrado (F3, #196). */
export const MOTIVO_DIVERGENCIA_ESTOQUE = "Saldo não registrado na produção"

export interface DivergenciaDeSaldoNaProducao {
  insumoId: string
  nome: string
  unidade: UnidadeBase
  necessario: string
  saldo: string
  faltante: string
  exigeValidade?: boolean
}

export interface DivisaoDaBaixa {
  /** Quanto sai do saldo existente (nunca mais que o saldo). */
  saldoExistente: Decimal
  /** Quanto falta e vira AJUSTE de divergência. */
  faltante: Decimal
}

/**
 * Divide a baixa da produção entre o saldo existente e a divergência.
 * O saldo existente nunca fica negativo; a diferença vira AJUSTE com motivo fixo.
 */
export function dividirBaixaNaDivergencia(saldo: EntradaDecimal, baixa: EntradaDecimal): DivisaoDaBaixa {
  const saldoDecimal = paraDecimal(saldo, "Saldo de estoque")
  const baixaDecimal = paraDecimal(baixa, "Baixa da produção")
  const saldoDisponivel = saldoDecimal.gt(0) ? saldoDecimal : paraDecimal(0, "Saldo de estoque")
  if (saldoDisponivel.gte(baixaDecimal)) {
    return { saldoExistente: baixaDecimal, faltante: paraDecimal(0, "Faltante") }
  }
  return { saldoExistente: saldoDisponivel, faltante: baixaDecimal.minus(saldoDisponivel) }
}

export type DetalheDivergencia = Pick<
  DivergenciaDeSaldoNaProducao,
  "insumoId" | "nome" | "unidade" | "necessario" | "saldo" | "faltante"
> & { exigeValidade?: boolean }

const UNIDADES: readonly string[] = ["G", "ML", "UN"]

function texto(valor: unknown): valor is string {
  return typeof valor === "string"
}

/** Valida os detalhes estruturados do 409 SALDO_INSUFICIENTE (#196) antes de exibir na tela. */
export function ehDetalheDivergencia(valor: unknown): valor is DetalheDivergencia {
  if (typeof valor !== "object" || valor === null) return false
  const item = valor as Record<string, unknown>
  return texto(item.insumoId) && texto(item.nome) && texto(item.unidade) && UNIDADES.includes(item.unidade)
    && texto(item.necessario) && texto(item.saldo) && texto(item.faltante)
}

export function detalhesDeDivergencia(details: unknown): DetalheDivergencia[] {
  return Array.isArray(details) ? details.filter(ehDetalheDivergencia) : []
}
