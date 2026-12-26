export type MedicaoUsoIA = {
  etapa: string
  provedor: string
  modelo: string
  tokensEntrada: number
  tokensSaida: number
  /** Total informado pelo provedor, quando maior que entrada + saída (ex.: raciocínio). */
  tokensTotal?: number
  custoCentavos: number
  latenciaMs: number
}

export type RegistroUsoTokensIA = MedicaoUsoIA & {
  execucaoId: string
  origem: string
  criadoEm?: Date
}

export type AoUsarIA = (uso: MedicaoUsoIA) => void | Promise<void>

export type TotaisUsoIA = {
  chamadas: number
  tokensEntrada: number
  tokensSaida: number
  tokensTotal: number
  custoCentavos: number
  latenciaMs: number
}

export type GrupoUsoIA = TotaisUsoIA & { chave: string }

export type ResumoUsoIA = {
  total: TotaisUsoIA
  porEtapa: GrupoUsoIA[]
  porModelo: GrupoUsoIA[]
  porProvedor: GrupoUsoIA[]
}

export type ExecucaoUsoIA = TotaisUsoIA & {
  execucaoId: string
  origem: string
  inicioEm: Date
  fimEm: Date
  etapas: string[]
  modelos: string[]
}

export function tokensTotalDaMedicao(item: MedicaoUsoIA): number {
  const soma = item.tokensEntrada + item.tokensSaida
  return item.tokensTotal !== undefined && item.tokensTotal > soma ? item.tokensTotal : soma
}

export function calcularTotaisUsoIA(registros: readonly MedicaoUsoIA[]): TotaisUsoIA {
  return registros.reduce<TotaisUsoIA>(
    (acumulado, item) => ({
      chamadas: acumulado.chamadas + 1,
      tokensEntrada: acumulado.tokensEntrada + item.tokensEntrada,
      tokensSaida: acumulado.tokensSaida + item.tokensSaida,
      tokensTotal: acumulado.tokensTotal + tokensTotalDaMedicao(item),
      custoCentavos: acumulado.custoCentavos + item.custoCentavos,
      latenciaMs: acumulado.latenciaMs + item.latenciaMs,
    }),
    { chamadas: 0, tokensEntrada: 0, tokensSaida: 0, tokensTotal: 0, custoCentavos: 0, latenciaMs: 0 },
  )
}

/** Etapas do pipeline da coleta CLI: pré-análise → crawler → pós-processamento. */
export const ETAPAS_PIPELINE_COLETA_IA = [
  { chave: "PRE_ANALISE", rotulo: "Pré-análise" },
  { chave: "EXTRACAO_CRAWLER", rotulo: "Extração do crawler" },
  { chave: "POS_PROCESSAMENTO", rotulo: "Pós-processamento" },
] as const

const TOTAIS_VAZIOS: TotaisUsoIA = {
  chamadas: 0,
  tokensEntrada: 0,
  tokensSaida: 0,
  tokensTotal: 0,
  custoCentavos: 0,
  latenciaMs: 0,
}

/** Totais por etapa na ordem do pipeline, incluindo etapas sem chamada. */
export function resumirEtapasPipelineColetaIA(registros: readonly MedicaoUsoIA[]): GrupoUsoIA[] {
  const porChave = new Map(agruparUsoIA(registros, (registro) => registro.etapa).map((grupo) => [grupo.chave, grupo]))
  const etapas: GrupoUsoIA[] = ETAPAS_PIPELINE_COLETA_IA.map(({ chave }) => {
    const grupo = porChave.get(chave)
    porChave.delete(chave)
    return grupo ?? { chave, ...TOTAIS_VAZIOS }
  })
  for (const grupo of porChave.values()) etapas.push(grupo)
  return etapas
}

/** Relatório em texto do gasto de tokens de uma execução da coleta. */
export function linhasUsoPipelineColetaIA(execucaoId: string, registros: readonly MedicaoUsoIA[]): string[] {
  const etapas = resumirEtapasPipelineColetaIA(registros)
  const linhas = [
    `Uso de IA por etapa do pipeline (execução ${execucaoId})`,
    ...ETAPAS_PIPELINE_COLETA_IA.map(({ chave, rotulo }, indice) => {
      const grupo = etapas.find((item) => item.chave === chave)!
      return `  ${indice + 1}. ${rotulo} (${chave}): ${formatarTotaisUsoIA(grupo)}`
    }),
  ]
  for (const grupo of etapas) {
    if (ETAPAS_PIPELINE_COLETA_IA.some((etapa) => etapa.chave === grupo.chave)) continue
    linhas.push(`  ${grupo.chave}: ${formatarTotaisUsoIA(grupo)}`)
  }
  linhas.push(`  Total: ${formatarTotaisUsoIA(calcularTotaisUsoIA(registros))}`)
  if (!registros.length) {
    linhas.push("  Nenhuma chamada de IA foi registrada nesta execução. O pipeline pode ter usado o fallback determinístico.")
  }
  return linhas
}

export function agruparUsoIA(
  registros: readonly MedicaoUsoIA[],
  chave: (registro: MedicaoUsoIA) => string,
): GrupoUsoIA[] {
  const grupos = new Map<string, MedicaoUsoIA[]>()
  for (const registro of registros) {
    const identificador = chave(registro)
    const lista = grupos.get(identificador) ?? []
    lista.push(registro)
    grupos.set(identificador, lista)
  }
  return [...grupos.entries()]
    .map(([identificador, lista]) => ({ chave: identificador, ...calcularTotaisUsoIA(lista) }))
    .sort((a, b) => b.tokensTotal - a.tokensTotal || a.chave.localeCompare(b.chave))
}

export function resumirUsoIA(registros: readonly MedicaoUsoIA[]): ResumoUsoIA {
  return {
    total: calcularTotaisUsoIA(registros),
    porEtapa: agruparUsoIA(registros, (registro) => registro.etapa),
    porModelo: agruparUsoIA(registros, (registro) => registro.modelo),
    porProvedor: agruparUsoIA(registros, (registro) => registro.provedor),
  }
}

export function agruparExecucoesUsoIA(registros: readonly RegistroUsoTokensIA[]): ExecucaoUsoIA[] {
  const grupos = new Map<string, RegistroUsoTokensIA[]>()
  for (const registro of registros) {
    const lista = grupos.get(registro.execucaoId) ?? []
    lista.push(registro)
    grupos.set(registro.execucaoId, lista)
  }
  return [...grupos.entries()].map(([execucaoId, lista]) => {
    const datas = lista.map((item) => item.criadoEm ?? new Date(0))
    const inicioEm = new Date(Math.min(...datas.map((data) => data.getTime())))
    const fimEm = new Date(Math.max(...datas.map((data) => data.getTime())))
    return {
      execucaoId,
      origem: lista[0]!.origem,
      inicioEm,
      fimEm,
      etapas: [...new Set(lista.map((item) => item.etapa))],
      modelos: [...new Set(lista.map((item) => item.modelo))],
      ...calcularTotaisUsoIA(lista),
    }
  })
}

export function formatarNumeroUsoIA(valor: number): string {
  return valor.toLocaleString("pt-BR")
}

export function formatarCentavosUsoIA(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

export function formatarTotaisUsoIA(totais: TotaisUsoIA): string {
  return `${totais.chamadas} chamada(s) · ${formatarNumeroUsoIA(totais.tokensEntrada)} entrada + ${formatarNumeroUsoIA(totais.tokensSaida)} saída = ${formatarNumeroUsoIA(totais.tokensTotal)} tokens · ${formatarCentavosUsoIA(totais.custoCentavos)}`
}
