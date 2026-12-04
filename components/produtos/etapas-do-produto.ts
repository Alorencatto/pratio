/** Ordem das abas do formulário de produto (ADR 0038 + nutrição + rótulo). */
export const ETAPAS_DO_PRODUTO = ["identidade", "trabalho", "nutricao", "rotulo", "resumo", "cliente"] as const

export type EtapaDoProduto = (typeof ETAPAS_DO_PRODUTO)[number]

const ROTULOS: Record<EtapaDoProduto, string> = {
  identidade: "1. Identificação",
  trabalho: "2. Composição",
  nutricao: "3. Nutrição",
  rotulo: "4. Rótulo",
  resumo: "5. Custo e preço",
  cliente: "6. Cliente",
}

export function ehEtapaDoProduto(valor: string | null | undefined): valor is EtapaDoProduto {
  return ETAPAS_DO_PRODUTO.includes(valor as EtapaDoProduto)
}

export function rotuloDaEtapaDoProduto(etapa: EtapaDoProduto) {
  return ROTULOS[etapa]
}

/** Próxima aba; sem nutrição ou sem id (rótulo), pula as etapas indisponíveis. */
export function etapaSeguinteDoProduto(
  atual: EtapaDoProduto,
  opcoes: { temNutricao: boolean; temRotulo: boolean },
): EtapaDoProduto | null {
  const ordem = ETAPAS_DO_PRODUTO.filter((etapa) => {
    if (etapa === "nutricao") return opcoes.temNutricao
    if (etapa === "rotulo") return opcoes.temRotulo
    return true
  })
  const indice = ordem.indexOf(atual)
  if (indice < 0 || indice >= ordem.length - 1) return null
  return ordem[indice + 1] ?? null
}

export function rotuloDoContinuarDoProduto(proxima: EtapaDoProduto) {
  switch (proxima) {
    case "trabalho":
      return "Continuar para composição"
    case "nutricao":
      return "Continuar para nutrição"
    case "rotulo":
      return "Continuar para rótulo"
    case "resumo":
      return "Continuar para custo e preço"
    case "cliente":
      return "Continuar para o que o cliente vê"
    default:
      return "Continuar"
  }
}
