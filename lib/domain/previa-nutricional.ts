export const MACROS_DA_PREVIA = ["calorias", "proteinas", "carboidratos", "gorduras", "fibras", "sodio"] as const

export interface ValorDePrevia {
  valor: string | null
  estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
  unidade: string
}

export interface LinhaDePrevia {
  chave: (typeof MACROS_DA_PREVIA)[number]
  atual: ValorDePrevia | null
  proposto: ValorDePrevia | null
}

export function compararMacros(
  atual: ReadonlyMap<string, ValorDePrevia>,
  proposto: ReadonlyMap<string, ValorDePrevia>,
): LinhaDePrevia[] {
  return MACROS_DA_PREVIA.map((chave) => ({
    chave,
    atual: atual.get(chave) ?? null,
    proposto: proposto.get(chave) ?? null,
  }))
}
