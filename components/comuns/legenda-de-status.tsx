import { HStack } from "@astryxdesign/core/HStack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

interface ItemLegenda {
  variant: "success" | "warning" | "error" | "accent" | "neutral"
  label: string
  descricao: string
}

export function LegendaDeStatus({ itens, titulo }: { itens: ItemLegenda[]; titulo?: string }) {
  return (
    <VStack gap={2}>
      {titulo ? <Text weight="semibold" size="sm">{titulo}</Text> : null}
      <HStack gap={4} wrap="wrap">
        {itens.map((item) => (
          <HStack key={item.label} gap={1} vAlign="center">
            <StatusDot variant={item.variant} label={item.descricao} />
            <Text size="sm">{item.label}</Text>
          </HStack>
        ))}
      </HStack>
    </VStack>
  )
}
