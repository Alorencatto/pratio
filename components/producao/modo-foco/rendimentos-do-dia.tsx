"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarNumero } from "@/lib/domain/formatacao"
import type { RendimentoEsperadoDaReceita } from "@/lib/domain/rendimento-real"

const UNIDADE: Record<string, string> = { G: "g", ML: "ml", UN: "un" }

/** Campo "Rendeu quanto?" por receita do dia, sem custo (#204). */
export function RendimentosDoDia({
  esperados,
  valores,
  somenteLeitura,
  salvando,
  aoAlterar,
  aoRegistrar,
}: {
  esperados: RendimentoEsperadoDaReceita[]
  valores: Record<string, number | null>
  somenteLeitura: boolean
  salvando: boolean
  aoAlterar: (receitaId: string, valor: number | null) => void
  aoRegistrar: () => void
}) {
  if (esperados.length === 0) return null
  const preenchidos = esperados.every((item) => {
    const valor = valores[item.receitaId]
    return typeof valor === "number" && valor > 0
  })

  return (
    <VStack gap={3}>
      <Heading level={2}>Rendeu quanto?</Heading>
      <Text color="secondary">
        Informe o rendimento real de cada receita. A ficha só muda depois, com confirmação.
      </Text>
      {esperados.map((item) => (
        <VStack key={item.receitaId} gap={1}>
          <Text weight="semibold">{item.nome}</Text>
          <Text color="secondary">
            Esperado: {formatarNumero(item.qtdeEsperada, { max: 3 })} {UNIDADE[item.unidade] ?? item.unidade}
          </Text>
          <NumberInput
            label={`Rendeu quanto? (${UNIDADE[item.unidade] ?? item.unidade})`}
            value={valores[item.receitaId] ?? null}
            onChange={(valor) => aoAlterar(item.receitaId, valor)}
            isDisabled={somenteLeitura || salvando}
          />
        </VStack>
      ))}
      {somenteLeitura ? null : (
        <Button
          label="Registrar rendimento"
          variant="secondary"
          size="lg"
          isDisabled={!preenchidos || salvando}
          isLoading={salvando}
          onClick={aoRegistrar}
        />
      )}
    </VStack>
  )
}
