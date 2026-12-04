/** Ordem das abas do formulário de receita (ADR 0038 + nutrição). */
export const ETAPAS_DA_RECEITA = ["identidade", "trabalho", "nutricao", "resumo", "cliente"] as const

export type EtapaDaReceita = (typeof ETAPAS_DA_RECEITA)[number]

const ROTULOS: Record<EtapaDaReceita, string> = {
  identidade: "1. Identificação",
  trabalho: "2. Itens",
  nutricao: "3. Nutrição",
  resumo: "4. Custo",
  cliente: "5. Preparo",
}

export function ehEtapaDaReceita(valor: string | null | undefined): valor is EtapaDaReceita {
  return ETAPAS_DA_RECEITA.includes(valor as EtapaDaReceita)
}

export function rotuloDaEtapa(etapa: EtapaDaReceita) {
  return ROTULOS[etapa]
}

/** Próxima aba da jornada; sem nutrição, pula direto para o custo. */
export function etapaSeguinteDaReceita(atual: EtapaDaReceita, temNutricao: boolean): EtapaDaReceita | null {
  const ordem: EtapaDaReceita[] = temNutricao
    ? ["identidade", "trabalho", "nutricao", "resumo", "cliente"]
    : ["identidade", "trabalho", "resumo", "cliente"]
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
