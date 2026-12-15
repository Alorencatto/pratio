"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { ProgressBar } from "@astryxdesign/core/ProgressBar"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { ajustarQuantidadeNoFoco } from "@/lib/domain/producao-foco"

const QUANTIDADE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 })

/**
 * Cartão grande do modo foco: planejado, produzido, −/+, marcar pronto e ficha (#150).
 */
export function CartaoFocoProduto({
  nome,
  quantidadePlanejada,
  quantidadeProduzida,
  ocupado,
  somenteLeitura,
  erro,
  onAlterar,
  onFicha,
  onPerda,
  onTentarDeNovo,
}: {
  nome: string
  quantidadePlanejada: number
  quantidadeProduzida: number
  ocupado: boolean
  somenteLeitura: boolean
  erro: string | null
  onAlterar: (proxima: number) => void
  onFicha: () => void
  onPerda?: () => void
  onTentarDeNovo: () => void
}) {
  const pronto = quantidadeProduzida >= quantidadePlanejada && quantidadePlanejada > 0

  function mudar(delta: number | "pronto") {
    if (somenteLeitura || ocupado) return
    onAlterar(ajustarQuantidadeNoFoco({ atual: quantidadeProduzida, planejada: quantidadePlanejada, delta }))
  }

  return (
    <Card variant={pronto ? "green" : "default"} padding={5} className="pratio-modo-foco-cartao">
      <VStack gap={4}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <Heading level={2}>{nome}</Heading>
          </StackItem>
          <Text color="secondary">
            Planejado: {QUANTIDADE.format(quantidadePlanejada)}
          </Text>
        </HStack>

        <ProgressBar
          label={`${QUANTIDADE.format(quantidadeProduzida)} de ${QUANTIDADE.format(quantidadePlanejada)} produzidas`}
          value={Math.min(quantidadeProduzida, quantidadePlanejada)}
          max={Math.max(1, quantidadePlanejada)}
          variant={pronto ? "success" : "accent"}
        />

        <HStack gap={3} vAlign="center" wrap="wrap" className="pratio-modo-foco-controles">
          <Button
            label="Diminuir"
            size="lg"
            variant="secondary"
            isDisabled={somenteLeitura || ocupado || quantidadeProduzida <= 0}
            onClick={() => mudar(-1)}
          >
            −
          </Button>
          <Text weight="semibold" className="pratio-modo-foco-quantidade">
            {QUANTIDADE.format(quantidadeProduzida)}
          </Text>
          <Button
            label="Aumentar"
            size="lg"
            variant="secondary"
            isDisabled={somenteLeitura || ocupado || quantidadeProduzida >= quantidadePlanejada}
            onClick={() => mudar(1)}
          >
            +
          </Button>
          <Button
            label="Marcar como pronto"
            size="lg"
            variant="primary"
            isDisabled={somenteLeitura || ocupado || pronto}
            isLoading={ocupado}
            onClick={() => mudar("pronto")}
          />
          <Button
            label="Ficha técnica"
            size="lg"
            variant="ghost"
            onClick={onFicha}
          />
          {onPerda ? (
            <Button label="Registrar perda" size="lg" variant="secondary" onClick={onPerda} />
          ) : null}
        </HStack>

        {erro ? (
          <Banner
            status="error"
            title={erro}
            collapsible={false}
            endContent={
              <Button label="Tentar de novo" size="sm" variant="secondary" onClick={onTentarDeNovo} />
            }
          />
        ) : null}
      </VStack>
    </Card>
  )
}
