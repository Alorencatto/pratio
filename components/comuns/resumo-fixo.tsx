"use client"

import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

export interface ItemDeResumo {
  rotulo: string
  valor: string
}

/** Rodapé fixo com resumo financeiro ou de estado + ação principal (seção 21, Onda 1). */
export function ResumoFixo({
  titulo,
  itens,
  acao,
}: {
  titulo: string
  itens: ItemDeResumo[]
  acao: ReactNode
}) {
  return (
    <section aria-label={titulo} className="pratio-resumo-fixo">
      <HStack gap={3} vAlign="center" wrap="wrap">
        {itens.length ? (
          <StackItem size="fill">
            <VStack gap={0}>
              {itens.map((item) => (
                <Text key={item.rotulo} type="supporting">
                  {item.rotulo}: <Text weight="semibold">{item.valor}</Text>
                </Text>
              ))}
            </VStack>
          </StackItem>
        ) : null}
        {acao}
      </HStack>
    </section>
  )
}
