import type { ISODateString } from "@/lib/domain/datas"
import type { RendimentoEsperadoDaReceita } from "@/lib/domain/rendimento-real"
import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"
import type { LoteDaOrdem } from "@/lib/services/ordens-producao"

export type ItemDoModoFoco = {
  produtoId: string
  nome: string
  quantidadePlanejada: number
  quantidadeProduzida: number
  /** Presente quando há ordem do dia (Estoque). */
  itemOrdemId?: string
  estocavel?: boolean
  exigeValidade?: boolean
  validadeDias?: number | null
}

export type DadosDoModoFoco = {
  data: ISODateString
  incluirPendentes: boolean
  comEstoque: boolean
  ordemId: string | null
  ordemConcluida: boolean
  itens: ItemDoModoFoco[]
  fichasTecnicas: Record<string, FichaTecnicaDoProduto>
  preparos: PreparoConsolidado[]
  /** Lotes já criados quando o dia aberto já estava concluído (#195). */
  lotesIniciais?: LoteDaOrdem[]
  rendimentosEsperados: RendimentoEsperadoDaReceita[]
  voltarHref: string
}
