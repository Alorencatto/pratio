export type PrecoExibicao = { valor: number; rotulo: string }

export type MercadoComparativo = {
  fonteId: string
  codigo: string
  nome: string
  status: string
  produtoId?: string
  produtoNome?: string
  url?: string
  comparavel: boolean
  preco: PrecoExibicao | null
  precoPorUnidadeBaseCentavos?: number | null
  coletadoEm: string | null
  semDadosDesde: string | null
  aviso: string | null
}

export type ItemComparativo = {
  linhaId?: string
  insumoId: string
  nome: string
  produtoNome?: string | null
  confirmada?: boolean
  unidadeBase: "G" | "ML" | "UN"
  precoCadastrado: PrecoExibicao | null
  mercados: MercadoComparativo[]
  menorPrecoPorUnidadeBaseCentavos: number | null
  economiaPercentual: number | null
}

export type FonteComparativo = {
  id: string
  codigo: string
  nome: string
  ultimaColetaOkEm: string | null
  ultimaFalhaEm: string | null
  ultimoErro: string | null
}

export type ComparativoData = {
  fontes: FonteComparativo[]
  itens: ItemComparativo[]
  proximoCursor: string | null
}

export type ItemLigacao = {
  insumoId: string
  nome: string
  unidadeBase: string
  mercados: {
    fonteId: string
    codigo: string
    nome: string
    status: string
    produtoId: string | null
    produtoNome: string | null
  }[]
}

export type LigacoesData = {
  itens: ItemLigacao[]
  proximoCursor: string | null
}
