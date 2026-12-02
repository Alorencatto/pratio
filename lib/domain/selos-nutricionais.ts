/** 20% do VD de proteína da IN 75 (50 g). Selo comercial, não impresso no rótulo. */
export const GRAMAS_ALTO_EM_PROTEINA = 10

export type SeloComercial = "ALTO_EM_PROTEINA" | "SEM_LACTOSE"

export interface EntradaSelos {
  estadoCalculo: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  proteinaPorPorcao: number | null
  estadoProteina: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
  estadoAlergenico: "PENDENTE" | "REVISADO"
  alergenicos: ReadonlyArray<{ chave: string; estado: "CONTEM" | "PODE_CONTER" | "DESCONHECIDO" | "NAO_CONTEM" }>
}

export function selosComerciais(entrada: EntradaSelos): SeloComercial[] {
  if (entrada.estadoCalculo !== "COMPLETO") return []
  const selos: SeloComercial[] = []
  if (entrada.estadoProteina === "CONHECIDO" && entrada.proteinaPorPorcao !== null && entrada.proteinaPorPorcao >= GRAMAS_ALTO_EM_PROTEINA) {
    selos.push("ALTO_EM_PROTEINA")
  }
  if (entrada.estadoAlergenico === "REVISADO") {
    const leite = entrada.alergenicos.find((item) => item.chave === "LEITE")
    const lactose = entrada.alergenicos.find((item) => item.chave === "LACTOSE")
    if (leite?.estado === "NAO_CONTEM" && lactose?.estado === "NAO_CONTEM") selos.push("SEM_LACTOSE")
  }
  return selos
}

export const ROTULO_SELO: Record<SeloComercial, string> = {
  ALTO_EM_PROTEINA: "Alto em proteína",
  SEM_LACTOSE: "Sem lactose",
}
