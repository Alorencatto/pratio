"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Visão Por receita: fornadas e sobra do período (#198). Sem custo. */
export function PreparoPorReceita({ preparos }: { preparos: PreparoConsolidado[] }) {
  if (preparos.length === 0) {
    return (
      <EmptyState
        title="Nenhuma receita neste período"
        description="Os produtos planejados não usam receitas, só insumos diretos."
      />
    )
  }

  return (
    <VStack gap={3}>
      <List hasDividers density="compact">
        {preparos.map((preparo) => (
          <ListItem
            key={preparo.receitaId}
            label={preparo.nome}
            description={[
              preparo.tempoPreparoMin !== null ? `${NUMERO.format(preparo.tempoPreparoMin)} min` : null,
              `${NUMERO.format(preparo.fornadas)} ${preparo.fornadas === 1 ? "fornada" : "fornadas"}`,
              `necessário ${NUMERO.format(preparo.fator)} · sobra ${NUMERO.format(preparo.sobraFator)}`,
              `rendimento útil ${NUMERO.format(preparo.rendimentoUtil)} ${preparo.rendimentoUnidade.toLowerCase()}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        ))}
      </List>
      {preparos.some((p) => p.modoPreparo) ? (
        <VStack gap={2}>
          <Heading level={3}>Preparo</Heading>
          {preparos
            .filter((p) => p.modoPreparo)
            .map((preparo) => (
              <VStack key={`modo-${preparo.receitaId}`} gap={1}>
                <Text weight="semibold">{preparo.nome}</Text>
                <Text color="secondary">{preparo.modoPreparo}</Text>
              </VStack>
            ))}
        </VStack>
      ) : null}
    </VStack>
  )
}
