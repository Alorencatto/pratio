"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { MoreMenu } from "@astryxdesign/core/MoreMenu"
import { StackItem } from "@astryxdesign/core/Stack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { compartilharLink } from "@/components/comuns/compartilhar"

export interface CardapioResumo {
  id: string
  titulo: string
  periodo: string
  publicado: boolean
  itens: number
  pedidos: number
  url: string
}

interface CartaoCardapioProps {
  cardapio: CardapioResumo
  ocupado: boolean
  onAviso: (texto: string) => void
  onAcao: (acao: "publicar" | "despublicar" | "copiar") => void
}

/** Card mobile de cardápio com compartilhamento em 1 toque e ações no menu (RF-301, RF-302). */
export function CartaoCardapio({ cardapio, ocupado, onAviso, onAcao }: CartaoCardapioProps) {
  return (
    <Card>
      <article>
        <VStack gap={3}>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <Heading level={2}>{cardapio.titulo}</Heading>
            </StackItem>
            <StatusDot
              variant={cardapio.publicado ? "success" : "neutral"}
              label={cardapio.publicado ? "Publicado" : "Rascunho"}
            />
          </HStack>
          <Text color="secondary">
            {cardapio.periodo} · {cardapio.itens} {cardapio.itens === 1 ? "produto" : "produtos"} ·{" "}
            {cardapio.pedidos} {cardapio.pedidos === 1 ? "pedido" : "pedidos"}
          </Text>
          <HStack gap={2} wrap="wrap" vAlign="center">
            {cardapio.publicado ? (
              <Button
                label="Compartilhar"
                variant="primary"
                size="lg"
                onClick={async () => {
                  const resultado = await compartilharLink({
                    titulo: cardapio.titulo,
                    url: cardapio.url,
                  })
                  if (resultado === "copiado") onAviso("Link copiado")
                }}
              />
            ) : (
              <Button
                label="Publicar"
                variant="primary"
                size="lg"
                isLoading={ocupado}
                onClick={() => onAcao("publicar")}
              />
            )}
            <Button label="Editar" variant="secondary" size="lg" href={`/cardapios/${cardapio.id}`} />
            <MoreMenu
              label={`Mais ações de ${cardapio.titulo}`}
              alignment="end"
              items={[
                {
                  label: cardapio.publicado ? "Despublicar" : "Publicar",
                  onClick: () => onAcao(cardapio.publicado ? "despublicar" : "publicar"),
                },
                {
                  label: "Copiar semana",
                  onClick: () => onAcao("copiar"),
                },
              ]}
            />
          </HStack>
        </VStack>
      </article>
    </Card>
  )
}
