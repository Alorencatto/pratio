// IDs das regiões de PainelDeFormulario, na ordem da operação.
export const ETAPAS_DO_ESTOQUE = ["identidade", "trabalho", "resumo", "cliente"] as const
export type EtapaDoEstoque = (typeof ETAPAS_DO_ESTOQUE)[number]

const ROTULOS = {
  identidade: "Item",
  trabalho: "Movimentação",
  resumo: "Histórico",
  cliente: "Compras registradas",
}

export function ehEtapaDoEstoque(valor: string): valor is EtapaDoEstoque {
  return ETAPAS_DO_ESTOQUE.some((etapa) => etapa === valor)
}

export function etapaSeguinteDoEstoque(atual: EtapaDoEstoque, temCompras: boolean): EtapaDoEstoque | null {
  const proxima = ETAPAS_DO_ESTOQUE[ETAPAS_DO_ESTOQUE.indexOf(atual) + 1]
  return proxima === "cliente" && !temCompras ? null : proxima ?? null
}

export function rotuloDaEtapa(etapa: EtapaDoEstoque) {
  return `${ETAPAS_DO_ESTOQUE.indexOf(etapa) + 1}. ${ROTULOS[etapa]}`
}

export function rotuloDoContinuar(etapa: EtapaDoEstoque) {
  return `Continuar para ${ROTULOS[etapa].toLowerCase()}`
}
