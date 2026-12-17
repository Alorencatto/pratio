import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { PreparoDaFicha } from "@/lib/services/producao"

/** Tempo e modo de preparo das receitas do produto; some quando não há nada preenchido (#194). */
export function PreparoDaFichaView({ preparos }: { preparos: readonly PreparoDaFicha[] }) {
  if (preparos.length === 0) return null
  return (
    <VStack gap={3} className="pratio-preparo-da-ficha">
      <Heading level={3}>Modo de preparo</Heading>
      {preparos.map((preparo) => (
        <VStack key={preparo.receitaId} gap={1}>
          <Heading level={4}>{preparo.nome}</Heading>
          {preparo.tempoPreparoMin !== null ? (
            <Text color="secondary">Tempo de preparo: {preparo.tempoPreparoMin} min</Text>
          ) : null}
          {preparo.modoPreparo ? (
            <Text className="whitespace-pre-line">{preparo.modoPreparo}</Text>
          ) : null}
        </VStack>
      ))}
    </VStack>
  )
}
