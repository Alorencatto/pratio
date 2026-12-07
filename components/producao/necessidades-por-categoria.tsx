"use client"

import { Collapsible } from "@astryxdesign/core/Collapsible"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { StackItem } from "@astryxdesign/core/Stack"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { rotuloDoMotivo } from "@/lib/domain/lista-compras"
import { agruparPorCategoria, descreverAbatimento, descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { separarNecessidadesDeCompra } from "@/lib/domain/producao-compras"
import { formatarReais } from "@/lib/domain/rotulos"

import type { NecessidadePlanejada } from "./tipos"

function ListaCobertos({ cobertos }: { cobertos: NecessidadePlanejada[] }) {
  const rotulo = cobertos.length === 1 ? "1 item já está no estoque" : `${cobertos.length} itens já estão no estoque`
  return (
    <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{rotulo}</Text>}>
      <List hasDividers density="compact">
        {cobertos.map((n) => (
          <ListItem
            key={n.insumoId}
            href={`/insumos/${n.insumoId}`}
            label={n.nome}
            description={<Text type="supporting">{[descreverAbatimento(n), n.categoria ?? undefined].filter(Boolean).join(" · ")}</Text>}
            endContent={<Text color="secondary">{formatarQuantidade(n.quantidadeNecessaria, n.unidade)}</Text>}
          />
        ))}
      </List>
    </Collapsible>
  )
}

/** Uma visão recolhível para compras, com categorias e itens cobertos (RF-503/504, #140). */
export function NecessidadesPorCategoria({ necessidades, custoTotal, custoProducao, custoReposicao }: {
  necessidades: NecessidadePlanejada[]
  custoTotal?: number
  custoProducao?: number
  custoReposicao?: number
}) {
  const { faltantes, cobertos } = separarNecessidadesDeCompra(necessidades)
  const contagem = faltantes.length === 1 ? "1 item para comprar" : `${faltantes.length} itens para comprar`

  return (
    <Collapsible
      defaultIsOpen
      trigger={
        <HStack gap={2} wrap="wrap" vAlign="center">
          <StackItem size="fill">
            <VStack gap={0.5}>
              <Text weight="semibold" type="large">O que comprar</Text>
              <Text color="secondary" type="supporting">{contagem}</Text>
            </VStack>
          </StackItem>
          {custoTotal === undefined ? null : <Text weight="semibold">{formatarReais(custoTotal)}</Text>}
        </HStack>
      }
    >
      <VStack gap={3}>
        {custoTotal === undefined ? null : (
          <VStack gap={1}>
            <Text color="secondary" type="supporting">
              {`Produção do período: ${formatarReais(custoProducao ?? 0)} · Reposição do mínimo: ${formatarReais(custoReposicao ?? 0)}`}
            </Text>
            <Text color="secondary" type="supporting">Embalagens compartilhadas são atribuídas primeiro à produção.</Text>
          </VStack>
        )}
        {faltantes.length === 0 ? (
          <EmptyState isCompact title="Nada para comprar neste período" description={necessidades.length === 0 ? "Não há insumos necessários neste período." : "Tudo o que a produção pede já está coberto pelo estoque."} />
        ) : agruparPorCategoria(faltantes).map((grupo) => (
          <Collapsible key={grupo.categoria} defaultIsOpen trigger={<Text weight="semibold">{`${grupo.categoria} · ${grupo.itens.length} ${grupo.itens.length === 1 ? "item" : "itens"}`}</Text>}>
            <List hasDividers density="compact">
              {grupo.itens.map((n) => (
                <ListItem
                  key={n.insumoId}
                  href={`/insumos/${n.insumoId}`}
                  label={n.nome}
                  description={<Text type="supporting">{`${rotuloDoMotivo(n.motivo)} · ${descreverEmbalagens(n)}`}</Text>}
                  endContent={
                    <VStack gap={0.5} hAlign="end">
                      <Text weight="semibold" textWrap="nowrap">{formatarQuantidade(n.quantidadeAComprar, n.unidade)}</Text>
                      {n.custoEstimadoCentavos === undefined ? null : <Text color="secondary" type="supporting" textWrap="nowrap">{formatarReais(n.custoEstimadoCentavos)}</Text>}
                    </VStack>
                  }
                />
              ))}
            </List>
          </Collapsible>
        ))}
        {cobertos.length > 0 ? <ListaCobertos cobertos={cobertos} /> : null}
      </VStack>
    </Collapsible>
  )
}
