import { paraDecimal, type Decimal } from "@/lib/domain/decimal"

/** Motivo fixo do ajuste ao concluir produção com saldo faltante (#196). */
export const MOTIVO_SALDO_NAO_REGISTRADO = "Saldo não registrado"

export type UnidadeDaDivergencia = "G" | "ML" | "UN"

export type NecessidadeParaDivergencia = {
  insumoId: string
  nome: string
  unidade: UnidadeDaDivergencia
  baixa: Decimal
}

export type DivergenciaDeInsumo = {
  insumoId: string
  nome: string
  unidade: UnidadeDaDivergencia
  necessario: string
  disponivel: string
  falta: string
}

/** Compara necessidade da ordem com o saldo atual; só entra quem não cobre a baixa. */
export function calcularDivergenciasDeEstoque(
  necessidades: readonly NecessidadeParaDivergencia[],
  saldos: ReadonlyMap<string, string>,
): DivergenciaDeInsumo[] {
  const divergencias: DivergenciaDeInsumo[] = []
  for (const item of necessidades) {
    const disponivel = paraDecimal(saldos.get(item.insumoId) ?? "0", `Saldo de ${item.nome}`)
    if (disponivel.gte(item.baixa)) continue
    const falta = item.baixa.minus(disponivel)
    divergencias.push({
      insumoId: item.insumoId,
      nome: item.nome,
      unidade: item.unidade,
      necessario: item.baixa.toFixed(item.unidade === "UN" ? 0 : 3),
      disponivel: disponivel.toFixed(item.unidade === "UN" ? 0 : 3),
      falta: falta.toFixed(item.unidade === "UN" ? 0 : 3),
    })
  }
  return divergencias
}
