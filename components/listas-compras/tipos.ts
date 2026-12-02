import type { ISODateString } from "@/lib/domain/datas"
import type { UnidadeDaLista } from "@/lib/domain/lista-compras-texto"

/** Lista de compras como `GET /api/v1/listas-compras/{id}` devolve (custos só para Dono e Gerente, D50). */
export interface ItemDaListaDeCompras {
  id: string
  nome: string
  categoria: string | null
  fornecedorPadrao: string | null
  unidade: UnidadeDaLista
  quantidadeNecessaria: number
  quantidadeEmEstoque: number
  quantidadeAComprar: number
  embalagem: { quantidade: number; precoCentavos?: number }
  embalagens: number
  comprado: boolean
  custoEstimadoCentavos?: number
}

export type StatusDaLista = "RASCUNHO" | "EM_ANDAMENTO" | "CONCLUIDA"

export interface DadosDaListaDeCompras {
  id: string
  titulo: string
  versao: number
  status: StatusDaLista
  geradaEm: string
  periodo: { de: ISODateString; ate: ISODateString }
  incluirPendentes: boolean
  pedidos: { quantidade: number; numeros: number[] }
  versoes: { id: string; versao: number; geradaEm: string }[]
  itens: ItemDaListaDeCompras[]
  observacao: string
  custoEstimadoCentavos?: number
}
