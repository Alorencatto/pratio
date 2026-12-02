import Decimal from "decimal.js"

type DecimalLike = string | number | { toString(): string }

export interface CalculoNutricionalParaSerializar {
  id: string
  estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  hashEntrada: string
  faltantes: string[]
  calculadoEm: Date | null
  nutrientes: Array<{
    nutriente: { chave: string; nome: string; grupo?: string | null; obrigatorioRotulo?: boolean }
    valorPorPorcao: DecimalLike | null
    valorPor100: DecimalLike | null
    estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
    unidade: "KCAL" | "G" | "MG" | "UG"
  }>
}

const decimalFormatado = (valor: DecimalLike | null) => (valor === null ? null : new Decimal(valor.toString()).toFixed(3))

export function serializarCalculoNutricional(calculo: CalculoNutricionalParaSerializar) {
  const nutrientes = calculo.nutrientes.map((item) => ({
    chave: item.nutriente.chave,
    nome: item.nutriente.nome,
    grupo: item.nutriente.grupo ?? null,
    obrigatorioRotulo: item.nutriente.obrigatorioRotulo ?? false,
    valorPorPorcao: decimalFormatado(item.valorPorPorcao),
    valorPor100: decimalFormatado(item.valorPor100),
    estado: item.estado,
    unidade: item.unidade,
  }))
  return {
    id: calculo.id,
    estado: calculo.estado,
    hashEntrada: calculo.hashEntrada,
    faltantes: calculo.faltantes,
    calculadoEm: calculo.calculadoEm?.toISOString() ?? null,
    nutrientes,
    cobertura: {
      total: nutrientes.length,
      conhecidos: nutrientes.filter((item) => item.estado !== "DESCONHECIDO").length,
      desconhecidos: nutrientes.filter((item) => item.estado === "DESCONHECIDO").length,
      obrigatoriosFaltantes: nutrientes.filter((item) => item.obrigatorioRotulo && item.estado === "DESCONHECIDO").map((item) => item.chave),
    },
  }
}
