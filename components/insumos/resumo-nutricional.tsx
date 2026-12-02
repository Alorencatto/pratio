import { Badge } from "@astryxdesign/core/Badge"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ReferenciaNutricional } from "@/lib/services/plataforma/importacao-nutricional"

interface Props {
  referencia: ReferenciaNutricional | null
}

const estado = {
  CONHECIDO: { label: "informado", variant: "success" as const },
  TRACO: { label: "traço", variant: "warning" as const },
  DESCONHECIDO: { label: "desconhecido", variant: "neutral" as const },
}

export function ResumoNutricionalInsumo({ referencia }: Props) {
  if (!referencia) {
    return (
      <VStack gap={2}>
        <Heading level={2}>Dados nutricionais</Heading>
        <Text type="supporting">Nenhuma referência nutricional vinculada.</Text>
      </VStack>
    )
  }

  return (
    <VStack gap={3}>
      <VStack gap={1}>
        <Heading level={2}>Dados nutricionais</Heading>
        <Text type="supporting">
          {"Referência: " + referencia.nome + " · " + referencia.fonte.codigo}
          {referencia.fonte.versao ? " · versão " + referencia.fonte.versao : ""}
        </Text>
      </VStack>
      <VStack gap={2}>
        {referencia.nutrientes.map((nutriente) => {
          const situacao = estado[nutriente.estado]
          return (
            <HStack key={nutriente.chave} gap={3} vAlign="center">
              <Text>{nutriente.nome}</Text>
              <Text type="supporting">
                {nutriente.valor === null ? "desconhecido" : nutriente.valor + " " + nutriente.unidade}
              </Text>
              <Badge label={situacao.label} variant={situacao.variant} />
            </HStack>
          )
        })}
      </VStack>
      {referencia.faltantes.length ? (
        <Text type="supporting">Faltantes: {referencia.faltantes.join(", ")}. O desconhecido não é zero.</Text>
      ) : null}
    </VStack>
  )
}
