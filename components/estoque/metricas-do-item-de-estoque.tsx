import { Badge } from "@astryxdesign/core/Badge"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export const rotulosDeMovimento = {
  ENTRADA: "Entrada",
  SAIDA: "Saída",
  AJUSTE: "Ajuste",
  PERDA: "Perda",
  PRODUCAO: "Produção",
} as const

export type TipoMovimentoEstoque = keyof typeof rotulosDeMovimento

const badgeDoTipo: Record<TipoMovimentoEstoque, "green" | "orange" | "blue" | "red" | "purple"> = {
  ENTRADA: "green",
  SAIDA: "orange",
  AJUSTE: "blue",
  PERDA: "red",
  PRODUCAO: "purple",
}

const statusDoTipo: Record<TipoMovimentoEstoque, "success" | "warning" | "error" | "accent" | "neutral"> = {
  ENTRADA: "success",
  SAIDA: "warning",
  AJUSTE: "accent",
  PERDA: "error",
  PRODUCAO: "accent",
}

export function BadgeDoTipoDeMovimento({ tipo }: { tipo: TipoMovimentoEstoque }) {
  return <Badge label={rotulosDeMovimento[tipo]} variant={badgeDoTipo[tipo]} />
}

export function statusDoTipoDeMovimento(tipo: TipoMovimentoEstoque) {
  return { label: rotulosDeMovimento[tipo], variant: statusDoTipo[tipo] }
}

export function MetricasDoItemDeEstoque({
  saldo,
  unidade,
  situacao,
  abaixo,
  semControle,
}: {
  saldo: string
  unidade: string
  situacao: string
  abaixo: boolean
  semControle: boolean
}) {
  const variante = semControle ? "neutral" : abaixo ? "warning" : "success"
  return (
    <HStack gap={3} wrap="wrap">
      <Card padding={4} variant="muted" elevation="none">
        <VStack gap={1}>
          <Text type="supporting" color="secondary">Saldo</Text>
          <Heading level={3}>
            {saldo} {unidade}
          </Heading>
        </VStack>
      </Card>
      <Card padding={4} variant="muted" elevation="none">
        <VStack gap={2}>
          <Text type="supporting" color="secondary">Situação</Text>
          <HStack gap={2} vAlign="center">
            <StatusDot variant={variante} label={situacao} />
            <Badge
              label={situacao}
              variant={semControle ? "neutral" : abaixo ? "warning" : "success"}
            />
          </HStack>
        </VStack>
      </Card>
    </HStack>
  )
}
