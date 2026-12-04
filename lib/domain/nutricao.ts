import { paraDecimal, type Decimal, type EntradaDecimal, zero } from "@/lib/domain/decimal"
import { converterValorNutricional } from "@/lib/domain/conversoes-nutricionais"

export type EstadoNutriente = "CONHECIDO" | "TRACO" | "DESCONHECIDO"
export type UnidadeNutrienteCalculavel = "KCAL" | "G" | "MG" | "UG"
export type BaseNutricionalCalculavel = "CRU" | "COZIDO" | "PRONTO"
export type UnidadeDeComposicao = "G" | "ML" | "UN"

export interface EntradaNutriente {
  chave: string
  valor: EntradaDecimal | null
  estado: EstadoNutriente
  unidade: UnidadeNutrienteCalculavel
}

export interface ComponenteNutricional {
  id: string
  nome?: string
  quantidade: EntradaDecimal
  unidade: UnidadeDeComposicao
  quantidadeEhBruta: boolean
  fatorCorrecao: EntradaDecimal
  fatorCoccao: EntradaDecimal
  baseNutricional: BaseNutricionalCalculavel
  pesoPorUnidadeG?: EntradaDecimal | null
  nutrientes: readonly EntradaNutriente[]
}

export interface EntradaCalculoNutricional {
  componentes: readonly ComponenteNutricional[]
  porcoes: EntradaDecimal
  quantidadeFinal?: EntradaDecimal
  unidadeFinal?: "G" | "ML"
}

export interface ResultadoNutriente {
  valor: Decimal | null
  estado: EstadoNutriente
  unidade: UnidadeNutrienteCalculavel
}

export interface PreparoNutricional {
  id: string
  nome: string
  quantidadeBruta: Decimal
  quantidadeLiquida: Decimal
  quantidadePreparada: Decimal
  unidade: "G" | "ML"
  fatorCorrecao: Decimal
  fatorCoccao: Decimal
  aplicouCoccao: boolean
  faltantes: string[]
}

export interface ResultadoNutricao {
  estado: "COMPLETO" | "INCOMPLETO"
  quantidadeFinal: Decimal | null
  unidadeFinal: "G" | "ML" | null
  porPorcao: ReadonlyMap<string, ResultadoNutriente>
  por100: ReadonlyMap<string, ResultadoNutriente>
  faltantes: string[]
  preparo: PreparoNutricional[]
}

interface ComponenteNormalizado {
  id: string
  nome: string
  quantidadeBruta: Decimal
  quantidadeLiquida: Decimal
  quantidadePreparada: Decimal
  fatorCorrecao: Decimal
  fatorCoccao: Decimal
  aplicouCoccao: boolean
  quantidadeNutrientes: Decimal
  quantidadeFinal: Decimal
  unidade: "G" | "ML"
  nutrientes: readonly EntradaNutriente[]
  faltantes: string[]
}

interface Acumulado {
  valor: Decimal
  unidade: UnidadeNutrienteCalculavel
  temTraco: boolean
  desconhecido: boolean
}

function quantidadeDoComponente(componente: ComponenteNutricional): ComponenteNormalizado {
  const quantidade = paraDecimal(componente.quantidade, "A quantidade do componente")
  if (quantidade.lte(0)) throw new Error("A quantidade do componente precisa ser maior que zero.")

  const fatorCorrecao = paraDecimal(componente.fatorCorrecao, "O fator de correção")
  if (fatorCorrecao.lt(1)) throw new Error("O fator de correção precisa ser maior ou igual a 1.")

  const fatorCoccao = paraDecimal(componente.fatorCoccao, "O fator de cocção")
  if (fatorCoccao.lte(0)) throw new Error("O fator de cocção precisa ser maior que zero.")

  const quantidadeLiquida = componente.quantidadeEhBruta ? quantidade.div(fatorCorrecao) : quantidade
  const aplicouCoccao = componente.baseNutricional === "CRU"
  const quantidadePreparada = aplicouCoccao ? quantidadeLiquida.mul(fatorCoccao) : quantidadeLiquida
  const faltantes = componente.nutrientes.filter((nutriente) => nutriente.estado === "DESCONHECIDO").map((nutriente) => nutriente.chave)
  const comum = {
    id: componente.id,
    nome: componente.nome ?? componente.id,
    fatorCorrecao,
    fatorCoccao,
    aplicouCoccao,
    nutrientes: componente.nutrientes,
    faltantes,
  }

  if (componente.unidade === "UN") {
    if (!componente.pesoPorUnidadeG) {
      throw new Error("A unidade UN exige peso por unidade para calcular nutrição.")
    }
    const peso = paraDecimal(componente.pesoPorUnidadeG, "O peso por unidade")
    if (peso.lte(0)) throw new Error("O peso por unidade precisa ser maior que zero.")
    return {
      ...comum,
      quantidadeBruta: quantidade.mul(peso),
      quantidadeLiquida: quantidadeLiquida.mul(peso),
      quantidadePreparada: quantidadePreparada.mul(peso),
      quantidadeNutrientes: quantidadeLiquida.mul(peso),
      quantidadeFinal: quantidadePreparada.mul(peso),
      unidade: "G" as const,
    }
  }

  return {
    ...comum,
    quantidadeBruta: quantidade,
    quantidadeLiquida,
    quantidadePreparada,
    quantidadeNutrientes: quantidadeLiquida,
    quantidadeFinal: quantidadePreparada,
    unidade: componente.unidade,
  }
}

function resultado(valor: Decimal | null, estado: EstadoNutriente, unidade: UnidadeNutrienteCalculavel): ResultadoNutriente {
  return { valor, estado, unidade }
}

/** Calcula nutrientes sem banco ou efeitos colaterais. RF-209/RF-1001. */
export function calcularNutricao(entrada: EntradaCalculoNutricional): ResultadoNutricao {
  if (entrada.componentes.length === 0) throw new Error("Informe ao menos um componente nutricional.")
  const porcoes = paraDecimal(entrada.porcoes, "O número de porções")
  if (porcoes.lte(0)) throw new Error("O número de porções precisa ser maior que zero.")

  const componentes = entrada.componentes.map(quantidadeDoComponente)
  const unidades = new Set(componentes.map((componente) => componente.unidade))
  const rendimentoInformado = entrada.quantidadeFinal !== undefined && entrada.quantidadeFinal !== null && Boolean(entrada.unidadeFinal)
  // Com rendimento (receita/produto) cada item escala macros na própria base (g ou ml).
  // Sem rendimento, a soma das quantidades exige uma única base.
  if (!rendimentoInformado && unidades.size !== 1) {
    throw new Error("Os componentes têm unidades incompatíveis para o cálculo.")
  }
  const unidade = entrada.unidadeFinal ?? componentes[0]?.unidade ?? null
  if (!unidade) throw new Error("A unidade final do cálculo não foi determinada.")
  if (!rendimentoInformado && entrada.unidadeFinal && unidades.size === 1 && !unidades.has(entrada.unidadeFinal)) {
    throw new Error("A unidade final é incompatível com os componentes.")
  }

  const quantidadeFinalCalculada = componentes.reduce((total, componente) => total.plus(componente.quantidadeFinal), zero())
  const quantidadeFinal = entrada.quantidadeFinal
    ? paraDecimal(entrada.quantidadeFinal, "A quantidade final")
    : quantidadeFinalCalculada
  if (quantidadeFinal.lte(0)) throw new Error("A quantidade final precisa ser maior que zero.")

  const acumulado = new Map<string, Acumulado>()
  for (const componente of componentes) {
    for (const nutriente of componente.nutrientes) {
      const atual = acumulado.get(nutriente.chave)
      const unidade = atual?.unidade ?? nutriente.unidade
      const valorConvertido = nutriente.valor === null || unidade === nutriente.unidade ? nutriente.valor : converterValorNutricional(nutriente.valor, nutriente.unidade, unidade)
      const item: Acumulado = atual ?? {
        valor: zero(),
        unidade,
        temTraco: false,
        desconhecido: false,
      }
      if (nutriente.estado === "DESCONHECIDO") {
        item.desconhecido = true
      } else if (nutriente.estado === "TRACO") {
        item.temTraco = true
      } else {
        if (valorConvertido === null) throw new Error("O nutriente " + nutriente.chave + " conhecido precisa ter valor.")
        item.valor = item.valor.plus(paraDecimal(valorConvertido, "O valor do nutriente " + nutriente.chave).mul(componente.quantidadeNutrientes).div(100))
      }
      acumulado.set(nutriente.chave, item)
    }
  }

  const porPorcao = new Map<string, ResultadoNutriente>()
  const por100 = new Map<string, ResultadoNutriente>()
  const faltantes: string[] = []
  for (const chave of [...acumulado.keys()].sort()) {
    const item = acumulado.get(chave) as Acumulado
    const estado: EstadoNutriente = item.desconhecido ? "DESCONHECIDO" : item.temTraco && item.valor.isZero() ? "TRACO" : "CONHECIDO"
    const valor = item.desconhecido ? null : item.valor
    if (estado === "DESCONHECIDO") faltantes.push(chave)
    porPorcao.set(chave, resultado(valor?.div(porcoes) ?? null, estado, item.unidade))
    por100.set(chave, resultado(valor?.mul(100).div(quantidadeFinal) ?? null, estado, item.unidade))
  }

  return {
    estado: faltantes.length ? "INCOMPLETO" : "COMPLETO",
    quantidadeFinal,
    unidadeFinal: unidade,
    porPorcao,
    por100,
    faltantes,
    preparo: componentes.map((componente) => ({
      id: componente.id,
      nome: componente.nome,
      quantidadeBruta: componente.quantidadeBruta,
      quantidadeLiquida: componente.quantidadeLiquida,
      quantidadePreparada: componente.quantidadePreparada,
      unidade: componente.unidade,
      fatorCorrecao: componente.fatorCorrecao,
      fatorCoccao: componente.fatorCoccao,
      aplicouCoccao: componente.aplicouCoccao,
      faltantes: componente.faltantes,
    })),
  }
}
