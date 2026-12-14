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
  /** Quantidade na unidade base (g, ml ou un), para ordenar o rótulo do maior para o menor. */
  quantidade?: number
  filhos?: readonly ComponenteAlergenico[]
}

export interface ResultadoAlergenicos {
  estado: EstadoRevisaoAlergenica
  ingredientes: string[]
  alergenicos: RegistroAlergenico[]
  componentesSemRegistro: string[]
}

const FORCA: Record<EstadoAlergenico, number> = { NAO_CONTEM: 0, DESCONHECIDO: 1, PODE_CONTER: 2, CONTEM: 3 }

function achatar(
  componentes: readonly ComponenteAlergenico[],
  quantidades: Map<string, number>,
  registros: Map<ChaveAlergenico, RegistroAlergenico>,
  semRegistro: string[],
) {
  for (const componente of componentes) {
    const quantidade = Number.isFinite(componente.quantidade) ? Math.max(0, Number(componente.quantidade)) : 0
    quantidades.set(componente.nome, (quantidades.get(componente.nome) ?? 0) + quantidade)
    if (!componente.alergenicos.length) semRegistro.push(componente.id)
    for (const registro of componente.alergenicos) {
      const atual = registros.get(registro.chave)
      if (!atual || FORCA[registro.estado] > FORCA[atual.estado]) {
        registros.set(registro.chave, { ...registro, origem: registro.origem === "MANUAL" ? "MANUAL" : "DERIVADO" })
      }
    }
    if (componente.filhos) achatar(componente.filhos, quantidades, registros, semRegistro)
  }
}

/** Ordena ingredientes do rótulo pela quantidade decrescente (ANVISA: maior proporção primeiro). */
export function ordenarIngredientesPorQuantidade(itens: ReadonlyArray<{ nome: string; quantidade: number }>): string[] {
  return [...itens]
    .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR"))
    .map((item) => item.nome)
}

export function derivarAlergenicos(entrada: { componentes: readonly ComponenteAlergenico[]; revisaoManual?: ResultadoAlergenicos }): ResultadoAlergenicos {
  if (entrada.revisaoManual) return entrada.revisaoManual
  const quantidades = new Map<string, number>()
  const registros = new Map<ChaveAlergenico, RegistroAlergenico>()
  const componentesSemRegistro: string[] = []
  achatar(entrada.componentes, quantidades, registros, componentesSemRegistro)
  const ingredientes = ordenarIngredientesPorQuantidade(
    [...quantidades.entries()].map(([nome, quantidade]) => ({ nome, quantidade })),
  )
  return {
    estado: componentesSemRegistro.length ? "PENDENTE" : "REVISADO",
    ingredientes,
    alergenicos: [...registros.values()].sort((a, b) => a.chave.localeCompare(b.chave)),
    componentesSemRegistro,
  }
}

/**
 * Assinatura dos itens do produto para invalidar alergênicos (RF-212 / #159).
 * Só o conjunto de insumos/receitas importa: quantidade, unidade e ordem não invalidam (R1).
 */
export function assinaturaDaComposicaoDoProduto(
  itens: ReadonlyArray<{ insumoId?: string | null; receitaId?: string | null; quantidade?: number | string; unidade?: string }>,
) {
  return JSON.stringify(
    itens
      .map((item) => ({
        insumoId: item.insumoId ?? null,
        receitaId: item.receitaId ?? null,
      }))
      .sort((a, b) =>
        `${a.insumoId ?? ""}:${a.receitaId ?? ""}`.localeCompare(`${b.insumoId ?? ""}:${b.receitaId ?? ""}`),
      ),
  )
}

/** Assinatura com quantidade e unidade — usada na nutrição, que depende das proporções. */
export function assinaturaDaComposicaoComQuantidades(
  itens: ReadonlyArray<{ insumoId?: string | null; receitaId?: string | null; quantidade: number | string; unidade: string }>,
) {
  return JSON.stringify(
    itens
      .map((item) => ({
        insumoId: item.insumoId ?? null,
        receitaId: item.receitaId ?? null,
        quantidade: Number(item.quantidade).toFixed(3),
        unidade: item.unidade,
      }))
      .sort((a, b) =>
        `${a.insumoId ?? ""}:${a.receitaId ?? ""}`.localeCompare(`${b.insumoId ?? ""}:${b.receitaId ?? ""}`)
        || a.quantidade.localeCompare(b.quantidade)
        || a.unidade.localeCompare(b.unidade),
      ),
  )
}

/**
 * Diz se a revisão manual gravada ainda cobre a composição derivada dos insumos (R2/R4/#159).
 * Conservador de propósito: sem declaração em algum insumo ou com estado `DESCONHECIDO`,
 * exige nova revisão (fail-safe; nunca vira "Não contém" por falta de dado).
 * "Pode conter" manual é preservado; só um "Contém" que sumiu do derivado invalida.
 */
export function revisaoContinuaValida(
  revisado: ReadonlyArray<Pick<RegistroAlergenico, "chave" | "estado">>,
  derivado: ReadonlyArray<Pick<RegistroAlergenico, "chave" | "estado">>,
  temComponenteSemDeclaracao: boolean,
): boolean {
  if (temComponenteSemDeclaracao) return false
  const revisadoPorChave = new Map(revisado.map((item) => [item.chave, item.estado]))
  for (const item of derivado) {
    if (item.estado === "DESCONHECIDO") return false
    if (item.estado === "NAO_CONTEM") continue
    const estadoRevisado = revisadoPorChave.get(item.chave)
    if (item.estado === "CONTEM") {
      if (estadoRevisado !== "CONTEM") return false
    } else if (estadoRevisado !== "CONTEM" && estadoRevisado !== "PODE_CONTER") {
      return false
    }
  }
  for (const item of revisado) {
    if (item.estado !== "CONTEM") continue
    const noDerivado = derivado.find((outro) => outro.chave === item.chave)
    if (!noDerivado || noDerivado.estado === "NAO_CONTEM" || noDerivado.estado === "DESCONHECIDO") return false
  }
  return true
}

/** Identidade dos itens de uma receita (insumo/sub-receita), sem quantidade — dispara R5. */
export function assinaturaDosItensDaReceita(
  itens: ReadonlyArray<{ insumoId?: string | null; subReceitaId?: string | null }>,
) {
  return JSON.stringify(
    itens
      .map((item) => ({
        insumoId: item.insumoId ?? null,
        subReceitaId: item.subReceitaId ?? null,
      }))
      .sort((a, b) =>
        `${a.insumoId ?? ""}:${a.subReceitaId ?? ""}`.localeCompare(`${b.insumoId ?? ""}:${b.subReceitaId ?? ""}`),
      ),
  )
}
