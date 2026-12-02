export const CHAVES_ALERGENICOS = ["TRIGO", "GLUTEN", "LEITE", "LACTOSE", "OVO", "SOJA", "AMENDOIM", "CASTANHAS", "PEIXE", "CRUSTACEOS", "SESAMO"] as const
export type ChaveAlergenico = (typeof CHAVES_ALERGENICOS)[number]
export type EstadoAlergenico = "CONTEM" | "PODE_CONTER" | "DESCONHECIDO" | "NAO_CONTEM"
export type OrigemAlergenico = "DECLARACAO" | "DERIVADO" | "MANUAL"
export type EstadoRevisaoAlergenica = "PENDENTE" | "REVISADO"

export interface RegistroAlergenico {
  chave: ChaveAlergenico
  estado: EstadoAlergenico
  origem: OrigemAlergenico
}

export interface ComponenteAlergenico {
  id: string
  nome: string
  alergenicos: readonly RegistroAlergenico[]
  filhos?: readonly ComponenteAlergenico[]
}

export interface ResultadoAlergenicos {
  estado: EstadoRevisaoAlergenica
  ingredientes: string[]
  alergenicos: RegistroAlergenico[]
  componentesSemRegistro: string[]
}

const FORCA: Record<EstadoAlergenico, number> = { NAO_CONTEM: 0, DESCONHECIDO: 1, PODE_CONTER: 2, CONTEM: 3 }

function achatar(componentes: readonly ComponenteAlergenico[], ingredientes: string[], registros: Map<ChaveAlergenico, RegistroAlergenico>, semRegistro: string[]) {
  for (const componente of componentes) {
    if (!ingredientes.includes(componente.nome)) ingredientes.push(componente.nome)
    if (!componente.alergenicos.length) semRegistro.push(componente.id)
    for (const registro of componente.alergenicos) {
      const atual = registros.get(registro.chave)
      if (!atual || FORCA[registro.estado] > FORCA[atual.estado]) registros.set(registro.chave, { ...registro, origem: registro.origem === "MANUAL" ? "MANUAL" : "DERIVADO" })
    }
    if (componente.filhos) achatar(componente.filhos, ingredientes, registros, semRegistro)
  }
}

export function derivarAlergenicos(entrada: { componentes: readonly ComponenteAlergenico[]; revisaoManual?: ResultadoAlergenicos }): ResultadoAlergenicos {
  if (entrada.revisaoManual) return entrada.revisaoManual
  const ingredientes: string[] = []
  const registros = new Map<ChaveAlergenico, RegistroAlergenico>()
  const componentesSemRegistro: string[] = []
  achatar(entrada.componentes, ingredientes, registros, componentesSemRegistro)
  return { estado: componentesSemRegistro.length ? "PENDENTE" : "REVISADO", ingredientes, alergenicos: [...registros.values()].sort((a, b) => a.chave.localeCompare(b.chave)), componentesSemRegistro }
}
