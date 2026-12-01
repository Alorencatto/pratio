import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

/** Bloco do painel "Hoje": título, apoio opcional, ação opcional e o conteúdo (RF-501). */
export function SecaoDoPainel({
  titulo,
  apoio,
  acao,
  children,
}: {
  titulo: string
  apoio?: string
  acao?: ReactNode
  children: ReactNode
}) {
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={0.5}>
              <Heading level={2}>{titulo}</Heading>
              {apoio ? <Text color="secondary">{apoio}</Text> : null}
            </VStack>
          </StackItem>
          {acao}
        </HStack>
        {children}
      </VStack>
    </Card>
  )
}
