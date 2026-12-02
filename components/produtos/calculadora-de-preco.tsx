"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarReais } from "@/lib/domain/rotulos"

export interface SimulacaoDePreco {
  custoTotal: number
  custoIndireto?: number
  precoSugeridoCentavos: number
  precoVendaCentavos: number
  margemRealPercent: number
  lucroUnitarioCentavos: number
  alerta: "OK" | "ATENCAO" | "NEGATIVA"
}

/** Painel de simulação de custo, margem e preço sugerido do produto (RF-205, RF-206). */
export function CalculadoraDePreco({
  simulacao,
  onAplicarSugerido,
}: {
  simulacao: SimulacaoDePreco | null
  onAplicarSugerido: (precoCentavos: number) => void
}) {
  return (
    <VStack gap={3}>
      {simulacao ? (
        <Card>
          <VStack gap={2}>
            <Text>Custo: {formatarReais(simulacao.custoTotal)}</Text>
            {simulacao.custoIndireto ? <Text>Rateio de custos indiretos: {formatarReais(simulacao.custoIndireto)}</Text> : null}
            <Text>Preço sugerido: {formatarReais(simulacao.precoSugeridoCentavos)}</Text>
            <Text>Margem real: {simulacao.margemRealPercent.toFixed(1)}%</Text>
            <Text>Lucro por unidade: {formatarReais(simulacao.lucroUnitarioCentavos)}</Text>
            <Button
              label="Aplicar preço sugerido"
              variant="secondary"
              size="lg"
              onClick={() => onAplicarSugerido(simulacao.precoSugeridoCentavos)}
            />
          </VStack>
        </Card>
      ) : (
        <Text>Adicione itens para calcular o preço.</Text>
      )}
      {simulacao?.alerta === "NEGATIVA" ? (
        <Banner
          status="error"
          title="Margem negativa"
          description="O preço praticado está abaixo do custo após taxas e impostos."
          collapsible={false}
        />
      ) : simulacao?.alerta === "ATENCAO" ? (
        <Banner
          status="warning"
          title="Margem abaixo do esperado"
          description="A margem real está abaixo de metade da margem alvo."
          collapsible={false}
        />
      ) : null}
    </VStack>
  )
}
