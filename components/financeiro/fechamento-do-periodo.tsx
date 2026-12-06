"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { ROTULO_CATEGORIA_CUSTO } from "@/lib/domain/custos-indiretos-rotulos"
import { formatarReais } from "@/lib/domain/rotulos"
import type { obterFechamentoFinanceiro } from "@/lib/services/financeiro"

type Fechamento = Awaited<ReturnType<typeof obterFechamentoFinanceiro>>

export function FechamentoDoPeriodo({ fechamento }: { fechamento: Fechamento }) {
  const cards = [
    ["Receita líquida", formatarReais(fechamento.receitaLiquidaCentavos)],
    ["Custo direto", formatarReais(fechamento.custoDiretoCentavos)],
    ["Margem de contribuição", formatarReais(fechamento.margemContribuicaoCentavos)],
    ["Custos indiretos", formatarReais(fechamento.custosIndiretosCentavos)],
    ["Resultado", formatarReais(fechamento.resultadoCentavos)],
  ] as const

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <VStack gap={1}>
          <Heading level={2}>Fechamento do período</Heading>
          <Text color="secondary">
            Receita líquida menos custo direto dos pedidos e custos indiretos rateados por competência.
          </Text>
        </VStack>
        <Button label="Gerenciar custos indiretos" href="/financeiro/custos-indiretos" variant="secondary" />
      </HStack>
      <HStack gap={2} wrap="wrap">
        {cards.map(([nome, valor]) => (
          <Card key={nome}>
            <VStack gap={1}>
              <Text color="secondary">{nome}</Text>
              <Text weight="bold">{valor}</Text>
            </VStack>
          </Card>
        ))}
      </HStack>
      {fechamento.semCustosIndiretos ? (
        <Text color="secondary">Nenhum custo indireto no período.</Text>
      ) : (
        <VStack gap={2}>
          <Heading level={3}>Indiretos por categoria</Heading>
          {fechamento.custosIndiretosPorCategoria.map((grupo) => (
            <Text key={grupo.categoria} color="secondary">
              {(ROTULO_CATEGORIA_CUSTO as Record<string, string>)[grupo.categoria] ?? grupo.categoria}
              : {formatarReais(grupo.totalCentavos)}
            </Text>
          ))}
        </VStack>
      )}
    </VStack>
  )
}
