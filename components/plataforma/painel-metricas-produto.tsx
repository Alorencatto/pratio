"use client"

import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ResumoMetricasProduto } from "@/lib/domain/metricas-produto"

/** Visão interna das métricas da seção 17 no backoffice (#37 / #27), sem PII. */
export function PainelMetricasProduto({ metricas }: { metricas: ResumoMetricasProduto }) {
  const cards = [
    {
      titulo: "Ativação (7 dias)",
      valor: `${metricas.ativacao.percentual}%`,
      detalhe: `${metricas.ativacao.ativados}/${metricas.ativacao.total} negócios · meta ≥ ${metricas.ativacao.metaPercentual}%`,
    },
    {
      titulo: "1º cardápio (mediana)",
      valor:
        metricas.tempoAtePrimeiroCardapio.medianaMinutos === null
          ? "—"
          : `${metricas.tempoAtePrimeiroCardapio.medianaMinutos} min`,
      detalhe: `Amostra: ${metricas.tempoAtePrimeiroCardapio.amostra} · meta ≤ ${metricas.tempoAtePrimeiroCardapio.metaMinutos} min`,
    },
    {
      titulo: "Retenção W4",
      valor: metricas.retencaoW4.percentual === null ? "—" : `${metricas.retencaoW4.percentual}%`,
      detalhe: `${metricas.retencaoW4.retidos}/${metricas.retencaoW4.elegiveis} elegíveis · meta ≥ ${metricas.retencaoW4.metaPercentual}%`,
    },
    {
      titulo: "Produtos com custo",
      valor: `${metricas.produtosComCusto.percentual}%`,
      detalhe: `${metricas.produtosComCusto.comCusto}/${metricas.produtosComCusto.totalAtivos} ativos · meta ≥ ${metricas.produtosComCusto.metaPercentual}%`,
    },
  ]

  return (
    <VStack gap={3}>
      <Heading level={2}>Métricas de produto (seção 17)</Heading>
      <HStack gap={3} wrap="wrap">
        {cards.map((card) => (
          <Card key={card.titulo} padding={4}>
            <VStack gap={1}>
              <Text size="sm" color="secondary">
                {card.titulo}
              </Text>
              <Heading level={3}>{card.valor}</Heading>
              <Text size="sm" color="secondary">
                {card.detalhe}
              </Text>
            </VStack>
          </Card>
        ))}
      </HStack>
    </VStack>
  )
}
