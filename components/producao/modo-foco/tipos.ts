import type { ISODateString } from "@/lib/domain/datas"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

export type ItemDoModoFoco = {
  produtoId: string
  nome: string
  quantidadePlanejada: number
  quantidadeProduzida: number
  /** Presente quando há ordem do dia (Estoque). */
  itemOrdemId?: string
  estocavel?: boolean
}

export type DadosDoModoFoco = {
  data: ISODateString
  incluirPendentes: boolean
  comEstoque: boolean
  ordemId: string | null
  ordemConcluida: boolean
  itens: ItemDoModoFoco[]
  fichasTecnicas: Record<string, FichaTecnicaDoProduto>
  voltarHref: string
}
