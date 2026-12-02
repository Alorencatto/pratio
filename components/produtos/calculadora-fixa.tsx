"use client"

import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { VStack } from "@astryxdesign/core/VStack"
import { Text } from "@astryxdesign/core/Text"
import { formatarReais } from "@/lib/domain/rotulos"

interface CalculadoraFixaProps {
  custoCentavos: number
  sugeridoCentavos: number
  praticadoCentavos: number
  margem: number
}

/**
 * Calculadora de preço fixa no rodapé mobile (seção 21.9, RF-203/205/208).
 * Sempre visível com custo, sugerido, margem e praticado.
 */
export function CalculadoraFixa({ custoCentavos, sugeridoCentavos, praticadoCentavos, margem }: CalculadoraFixaProps) {
  return (
    // eslint-disable-next-line react/forbid-elements -- Fixed positioning for mobile calculator
    // eslint-disable-next-line react/forbid-dom-props -- Inline styles required for fixed positioning
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: "var(--color-background-body)",
        borderTop: "1px solid var(--color-border-default)",
        padding: "var(--space-3)",
      }}
    >
      {/* eslint-disable-next-line react/forbid-elements -- Card wrapper for styling */}
      <Card>
        <VStack gap={2}>
          <HStack gap={4} vAlign="center" justify="between">
            <Text size="sm" color="secondary">
              Custo
            </Text>
            <Text size="sm" weight="semibold">
              {formatarReais(custoCentavos)}
            </Text>
          </HStack>
          <HStack gap={4} vAlign="center" justify="between">
            <Text size="sm" color="secondary">
              Sugerido
            </Text>
            <Text size="sm" weight="semibold">
              {formatarReais(sugeridoCentavos)}
            </Text>
          </HStack>
          <HStack gap={4} vAlign="center" justify="between">
            <Text size="sm" color="secondary">
              Margem
            </Text>
            <Text size="sm" weight="semibold">
              {margem.toFixed(1)}%
            </Text>
          </HStack>
          <HStack gap={4} vAlign="center" justify="between">
            <Text size="lg" weight="semibold">
              Preço final
            </Text>
            <Text size="lg" weight="bold">
              {formatarReais(praticadoCentavos)}
            </Text>
          </HStack>
        </VStack>
      </Card>
    </div>
  )
}
