/** Ordem das abas do formulário de produto (ADR 0038 + nutrição + rótulo). */
export const ETAPAS_DO_PRODUTO = ["identidade", "trabalho", "nutricao", "rotulo", "resumo", "cliente"] as const

export type EtapaDoProduto = (typeof ETAPAS_DO_PRODUTO)[number]

export interface OpcoesEtapasDoProduto {
  temNutricao: boolean
  temRotulo: boolean
}

const TITULOS_SEM_NUMERO: Record<EtapaDoProduto, string> = {
  identidade: "Identificação",
  trabalho: "Composição",
  nutricao: "Nutrição",
  rotulo: "Rótulo",
  resumo: "Custo e preço",
  cliente: "Cliente",
}

export function ehEtapaDoProduto(valor: string | null | undefined): valor is EtapaDoProduto {
  return ETAPAS_DO_PRODUTO.includes(valor as EtapaDoProduto)
}

export function etapasVisiveisDoProduto(
  opcoes: OpcoesEtapasDoProduto = { temNutricao: true, temRotulo: true },
): EtapaDoProduto[] {
  return ETAPAS_DO_PRODUTO.filter((etapa) => {
    if (etapa === "nutricao") return opcoes.temNutricao
    if (etapa === "rotulo") return opcoes.temRotulo
    return true
  })
}

export function rotuloDaEtapaDoProduto(
  etapa: EtapaDoProduto,
  opcoes: OpcoesEtapasDoProduto = { temNutricao: true, temRotulo: true },
) {
  const ordem = etapasVisiveisDoProduto(opcoes)
  const indice = ordem.indexOf(etapa)
  const numero = indice >= 0 ? indice + 1 : ETAPAS_DO_PRODUTO.indexOf(etapa) + 1
  return `${numero}. ${TITULOS_SEM_NUMERO[etapa]}`
}

/** Próxima aba; sem nutrição ou sem id (rótulo), pula as etapas indisponíveis. */
export function etapaSeguinteDoProduto(
  atual: EtapaDoProduto,
  opcoes: OpcoesEtapasDoProduto,
): EtapaDoProduto | null {
  const ordem = etapasVisiveisDoProduto(opcoes)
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
