import Decimal from "decimal.js"

export const TIPOS_MANUAIS_ESTOQUE = ["ENTRADA", "SAIDA", "AJUSTE", "PERDA"] as const
export type TipoManualEstoque = (typeof TIPOS_MANUAIS_ESTOQUE)[number]
export const LIMITE_ESTOQUE = "999999999.999"

export function calcularMovimentacaoEstoque(anterior: string, tipo: TipoManualEstoque, quantidade: string) {
  const saldo = new Decimal(anterior)
  const informado = new Decimal(quantidade)
  const atual = tipo === "AJUSTE" ? informado
    : tipo === "ENTRADA" ? saldo.plus(informado) : saldo.minus(informado)
  return { saldoAtual: atual, quantidadeMovimentada: atual.minus(saldo).abs() }
}
