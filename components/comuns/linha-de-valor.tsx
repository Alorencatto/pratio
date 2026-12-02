import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"

/** Linha "rótulo … valor" dos painéis de resumo (custo, preço, total). */
export function LinhaDeValor({ rotulo, valor, destaque = false }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <HStack gap={2} justify="between" vAlign="center">
      <Text size={destaque ? "base" : "sm"} color={destaque ? undefined : "secondary"}>
        {rotulo}
      </Text>
      <Text size={destaque ? "lg" : "sm"} weight={destaque ? "bold" : "semibold"}>
        {valor}
      </Text>
    </HStack>
  )
}
