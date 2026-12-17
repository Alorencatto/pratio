import { ErroApi } from "@/lib/http/cliente"
import type { OrdemDeProducaoData } from "@/lib/services/ordens-producao"

import type { ItemDoModoFoco } from "./tipos"

export function fundirComOrdem(itens: ItemDoModoFoco[], ordem: OrdemDeProducaoData): ItemDoModoFoco[] {
  return itens.map((item) => {
    const daOrdem = ordem.itens.find((o) => o.produtoId === item.produtoId)
    if (!daOrdem) return item
    return {
      ...item,
      itemOrdemId: daOrdem.id,
      estocavel: daOrdem.estocavel,
      exigeValidade: daOrdem.exigeValidade,
      validadeDias: daOrdem.validadeDias,
      quantidadeProduzida: daOrdem.qtdeProduzida,
    }
  })
}

export function aplicarQuantidades(
  itens: ItemDoModoFoco[],
  quantidades: ReadonlyMap<string, number>,
): ItemDoModoFoco[] {
  return itens.map((item) => ({
    ...item,
    quantidadeProduzida: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
  }))
}

export function mensagemDeFalha(falha: unknown, padrao: string) {
  return falha instanceof ErroApi ? falha.message : padrao
}
