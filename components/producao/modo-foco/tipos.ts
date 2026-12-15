import type { ISODateString } from "@/lib/domain/datas"
import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

export type ItemDoModoFoco = {
  produtoId: string
  nome: string
  quantidadePlanejada: number
  quantidadeProduzida: number
  /** Presente quando há ordem do dia (Estoque). */
  itemOrdemId?: string
  estocavel?: boolean
  validadeDias?: number | null
  exigeValidade?: boolean
}

export type DadosDoModoFoco = {
  data: ISODateString
  incluirPendentes: boolean
  comEstoque: boolean
  comNutricao: boolean
  ordemId: string | null
  ordemConcluida: boolean
  itens: ItemDoModoFoco[]
  fichasTecnicas: Record<string, FichaTecnicaDoProduto>
  preparosPorReceita: PreparoConsolidado[]
  voltarHref: string
}
