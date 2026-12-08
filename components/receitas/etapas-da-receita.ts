/** Ordem das abas do formulário de receita (ADR 0038 + nutrição). */
export const ETAPAS_DA_RECEITA = ["identidade", "trabalho", "nutricao", "resumo", "cliente"] as const

export type EtapaDaReceita = (typeof ETAPAS_DA_RECEITA)[number]

const TITULOS_SEM_NUMERO: Record<EtapaDaReceita, string> = {
  identidade: "Identificação",
  trabalho: "Itens",
  nutricao: "Nutrição",
  resumo: "Custo",
  cliente: "Preparo",
}

export function ehEtapaDaReceita(valor: string | null | undefined): valor is EtapaDaReceita {
  return ETAPAS_DA_RECEITA.includes(valor as EtapaDaReceita)
}

export function etapasVisiveisDaReceita(temNutricao = true): EtapaDaReceita[] {
  return temNutricao
    ? ["identidade", "trabalho", "nutricao", "resumo", "cliente"]
    : ["identidade", "trabalho", "resumo", "cliente"]
}

export function rotuloDaEtapa(etapa: EtapaDaReceita, temNutricao = true) {
  const ordem = etapasVisiveisDaReceita(temNutricao)
  const indice = ordem.indexOf(etapa)
  const numero = indice >= 0 ? indice + 1 : ETAPAS_DA_RECEITA.indexOf(etapa) + 1
  return `${numero}. ${TITULOS_SEM_NUMERO[etapa]}`
}

/** Próxima aba da jornada; sem nutrição, pula direto para o custo. */
export function etapaSeguinteDaReceita(atual: EtapaDaReceita, temNutricao: boolean): EtapaDaReceita | null {
  const ordem = etapasVisiveisDaReceita(temNutricao)
  const indice = ordem.indexOf(atual)
  if (indice < 0 || indice >= ordem.length - 1) return null
  return ordem[indice + 1] ?? null
}

export function rotuloDoContinuar(proxima: EtapaDaReceita) {
  switch (proxima) {
    case "trabalho":
      return "Continuar para itens"
    case "nutricao":
      return "Continuar para nutrição"
    case "resumo":
      return "Continuar para custo"
    case "cliente":
      return "Continuar para preparo"
    default:
      return "Continuar"
  }
}
