import { calcularCmvDominio, type ResultadoCmvDominio } from "@/lib/domain/cmv"
import type { RelatorioDePerdas } from "@/lib/domain/perda-estoque"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import type { ResultadoCustoRealizadoDoPeriodo } from "@/lib/services/custo-realizado"

export interface ResultadoCmv {
  periodo: PeriodoFinanceiro
  teorico: { centavos: number; percentualReceita: string | null }
  real: { centavos: number; percentualReceita: string | null } | null
  motivoRealIndisponivel: string | null
  desvioCentavos: number | null
  desvioPercentualReceita: string | null
  receitaBaseCentavos: number
  comprasRecebidasCentavos: number
  mensagemCompras: string | null
  causas: ResultadoCmvDominio["causas"] | null
  perdas: RelatorioDePerdas | null
  porInsumo: ResultadoCmvDominio["porInsumo"]
  avisos: string[]
  estoqueAtivo: boolean
  realizado: ResultadoCustoRealizadoDoPeriodo | null
}

export function respostaSemReal(
  periodo: PeriodoFinanceiro,
  cmvTeoricoCentavos: number,
  receitaBaseCentavos: number,
  motivo: string,
  comprasRecebidasCentavos: number,
  mensagemCompras: string,
  avisos: string[],
  estoqueAtivo: boolean,
): ResultadoCmv {
  const parcial = calcularCmvDominio({
    cmvTeoricoCentavos,
    receitaBaseCentavos,
    insumos: [],
    movimentacoes: [],
  })
  return {
    periodo,
    teorico: { centavos: cmvTeoricoCentavos, percentualReceita: parcial.cmvTeoricoPercentual },
    real: null,
    motivoRealIndisponivel: motivo,
    desvioCentavos: null,
    desvioPercentualReceita: null,
    receitaBaseCentavos,
    comprasRecebidasCentavos,
    mensagemCompras,
    causas: null,
    perdas: null,
    porInsumo: [],
    avisos,
    estoqueAtivo,
    realizado: null,
  }
}
