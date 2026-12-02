import Decimal from "decimal.js"

type DecimalLike = string | number | { toString(): string }

export interface CalculoNutricionalParaSerializar {
  id: string
  estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  hashEntrada: string
  faltantes: string[]
  calculadoEm: Date | null
  nutrientes: Array<{
    nutriente: { chave: string; nome: string }
    valorPorPorcao: DecimalLike | null
    valorPor100: DecimalLike | null
    estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
    unidade: "KCAL" | "G" | "MG" | "UG"
  }>
}

const decimalFormatado = (valor: DecimalLike | null) => (valor === null ? null : new Decimal(valor.toString()).toFixed(3))

export function serializarCalculoNutricional(calculo: CalculoNutricionalParaSerializar) {
  return {
    id: calculo.id,
    estado: calculo.estado,
    hashEntrada: calculo.hashEntrada,
    faltantes: calculo.faltantes,
    calculadoEm: calculo.calculadoEm?.toISOString() ?? null,
    nutrientes: calculo.nutrientes.map((item) => ({
      chave: item.nutriente.chave,
      nome: item.nutriente.nome,
      valorPorPorcao: decimalFormatado(item.valorPorPorcao),
      valorPor100: decimalFormatado(item.valorPor100),
      estado: item.estado,
      unidade: item.unidade,
    })),
  }
}
