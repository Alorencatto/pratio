import type { ISODateString } from "@/lib/domain/datas"
import type { UnidadeDaLista } from "@/lib/domain/lista-compras-texto"
import type { MotivoDaCompra } from "@/lib/domain/lista-compras"
import type { ColunaDoQuadroDeProducao } from "@/lib/domain/producao-quadro"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

/** Formato das respostas de `/api/v1/producao` e `/necessidades` usado pelas telas (campos de custo só Dono e Gerente). */
export interface ProdutoPlanejado {
  produtoId: string
  nome: string
  quantidade: number
  porData: { data: ISODateString; quantidade: number }[]
  custoEstimadoCentavos?: number
}

export interface NecessidadePlanejada {
  insumoId: string
  nome: string
  categoria: string | null
  fornecedorPadrao: string | null
  unidade: UnidadeDaLista
  quantidadeNecessaria: number
  quantidadeEmEstoque: number
  quantidadeAComprar: number
  embalagem: { quantidade: number; precoCentavos?: number }
  embalagens: number
  custoEstimadoCentavos?: number
  /** #140: motivo da compra e parcelas de quantidade. */
  motivo: MotivoDaCompra
  quantidadeDaProducao: number
  quantidadeDaReposicao: number
}

export interface DadosDeProducao {
  periodo: { de: ISODateString; ate: ISODateString; incluirPendentes: boolean }
  pedidos: number
  unidades: number
  produtos: ProdutoPlanejado[]
  quadro: ColunaDoQuadroDeProducao[]
  fichasTecnicas: Record<string, FichaTecnicaDoProduto>
  necessidades: NecessidadePlanejada[]
  /** Custo proporcional ao que será produzido (Dono e Gerente). */
  custoEstimadoCentavos?: number
  /** Custo das embalagens inteiras a comprar (Dono e Gerente). */
  custoDeComprasCentavos?: number
  /** #140: custo da produção do período (Dono e Gerente). */
  custoDaProducaoCentavos?: number
  /** #140: custo da reposição do mínimo (Dono e Gerente). */
  custoDaReposicaoCentavos?: number
  /** RF-509: marcar produzido sem módulo Estoque. */
  podeMarcarProducao?: boolean
  /** RF-510: gerar ordens diárias do período de uma vez (só com Estoque, ≤ 7 dias). */
  podeGerarOrdensDoPeriodo?: boolean
}
