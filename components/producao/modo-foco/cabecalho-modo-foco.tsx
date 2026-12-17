"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import type { ISODateString } from "@/lib/domain/datas"

export function CabecalhoModoFoco({
  data,
  comEstoque,
  voltarHref,
}: {
  data: ISODateString
  comEstoque: boolean
  voltarHref: string
}) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={1}>
          <Heading level={1}>Modo foco · {dataBrasileira(data)}</Heading>
          <Text color="secondary">
            {comEstoque
              ? "Marque o produzido; a baixa de insumos só acontece ao concluir o dia."
              : "Marque o produzido. Sem Estoque, não há baixa de insumos."}
          </Text>
        </VStack>
      </StackItem>
      <Button label="Sair" variant="secondary" size="lg" href={voltarHref} />
    </HStack>
  )
}
