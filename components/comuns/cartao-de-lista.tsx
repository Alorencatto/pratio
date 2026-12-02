"use client"

import { Card } from "@astryxdesign/core/Card"
import { ClickableCard } from "@astryxdesign/core/ClickableCard"
import { HStack } from "@astryxdesign/core/HStack"
import { MoreMenu } from "@astryxdesign/core/MoreMenu"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

interface CartaoDeListaProps {
  titulo: string
  subtitulo?: string
  descricao?: string
  valor?: string
  status?: { label: string; variant: "success" | "warning" | "error" | "accent" | "neutral" }
  acoes?: { id: string; label: string; onClick: () => void; isDestructive?: boolean }[]
  href?: string
  onClick?: () => void
}

/**
 * Card genérico para listas no celular (Fase 1.1).
 * No desktop, as listas usam Table.
 */
export function CartaoDeLista({ titulo, subtitulo, descricao, valor, status, acoes, href, onClick }: CartaoDeListaProps) {
  const conteudo = (
    <HStack gap={3} vAlign="center">
      <VStack gap={0} style={{ flex: 1 }}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text weight="semibold">{titulo}</Text>
          {status ? <StatusDot variant={status.variant} label={status.label} /> : null}
        </HStack>
        {subtitulo ? <Text color="secondary" size="sm">{subtitulo}</Text> : null}
        {descricao ? <Text color="secondary" size="sm">{descricao}</Text> : null}
      </VStack>
      {valor ? <Text weight="semibold">{valor}</Text> : null}
    </HStack>
  )

  if (href) {
    return (
      <ClickableCard href={href} label={titulo}>
        {conteudo}
        {acoes && acoes.length > 0 ? (
          <HStack gap={0} hAlign="end">
            <MoreMenu items={acoes.map((a) => ({ id: a.id, label: a.label, onClick: a.onClick, isDestructive: a.isDestructive }))} />
          </HStack>
        ) : null}
      </ClickableCard>
    )
  }

  if (onClick) {
    return (
      <ClickableCard onClick={onClick} label={titulo}>
        {conteudo}
        {acoes && acoes.length > 0 ? (
          <HStack gap={0} hAlign="end">
            <MoreMenu items={acoes.map((a) => ({ id: a.id, label: a.label, onClick: a.onClick, isDestructive: a.isDestructive }))} />
          </HStack>
        ) : null}
      </ClickableCard>
    )
  }

  return (
    <Card>
      <VStack gap={2}>
        {conteudo}
        {acoes && acoes.length > 0 ? (
          <HStack gap={0} hAlign="end">
            <MoreMenu items={acoes.map((a) => ({ id: a.id, label: a.label, onClick: a.onClick, isDestructive: a.isDestructive }))} />
          </HStack>
        ) : null}
      </VStack>
    </Card>
  )
} human: 
Continue