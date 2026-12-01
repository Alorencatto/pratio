import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList"
import { Text } from "@astryxdesign/core/Text"

import { formatarReais } from "@/lib/domain/rotulos"
import type { PainelFinanceiro } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

/** Pagamentos dos pedidos do dia. O critério fica visível para que ninguém some o parcial duas vezes. */
export function SecaoFinanceira({ financeiro }: { financeiro: PainelFinanceiro }) {
  return (
    <SecaoDoPainel titulo="Pagamentos">
      <MetadataList columns="multi">
        <MetadataListItem label="Recebido">{formatarReais(financeiro.recebidoCentavos)}</MetadataListItem>
        <MetadataListItem label="A receber">{formatarReais(financeiro.aReceberCentavos)}</MetadataListItem>
        <MetadataListItem label="Pedidos pagos">{String(financeiro.pagos)}</MetadataListItem>
        <MetadataListItem label="Pagos em parte">{String(financeiro.parciais)}</MetadataListItem>
        <MetadataListItem label="Não pagos">{String(financeiro.naoPagos)}</MetadataListItem>
      </MetadataList>
      <Text color="secondary">{financeiro.criterio}</Text>
    </SecaoDoPainel>
  )
}
