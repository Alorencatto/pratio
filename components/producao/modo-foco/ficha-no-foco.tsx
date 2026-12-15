"use client"

import { Drawer } from "@astryxdesign/core/Drawer"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

const QUANTIDADE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

function rotuloTempo(minutos: number | null): string | null {
  if (minutos === null) return null
  return `${QUANTIDADE.format(minutos)} min`
}

/** Ficha técnica em gaveta no modo foco (#150 / #194): totais do dia e preparo. */
export function FichaNoFoco({
  nome,
  ficha,
  quantidadePlanejada,
  aberta,
  aoFechar,
}: {
  nome: string
  ficha: FichaTecnicaDoProduto | undefined
  quantidadePlanejada: number
  aberta: boolean
  aoFechar: () => void
}) {
  const preparos = ficha?.preparos ?? []

  return (
    <Drawer
      isOpen={aberta}
      onOpenChange={(aberto) => {
        if (!aberto) aoFechar()
      }}
      label={`Ficha técnica de ${nome}`}
      side="end"
      width={420}
      padding={5}
    >
      <VStack gap={4}>
        <Heading level={2}>{nome}</Heading>

        <VStack gap={2}>
          <Heading level={3}>
            Insumos para {QUANTIDADE.format(quantidadePlanejada)}{" "}
            {quantidadePlanejada === 1 ? "unidade" : "unidades"}
          </Heading>
          {ficha && ficha.insumos.length > 0 ? (
            <List hasDividers density="compact">
              {ficha.insumos.map((insumo) => (
                <ListItem
                  key={insumo.insumoId}
                  label={insumo.nome}
                  endContent={
                    <Text weight="semibold">
                      {formatarQuantidade(insumo.quantidadePorUnidade * quantidadePlanejada, insumo.unidade)}
                    </Text>
                  }
                />
              ))}
            </List>
          ) : (
            <Text color="secondary">Nenhum insumo calculado para este produto.</Text>
          )}
        </VStack>

        {preparos.length > 0 ? (
          <VStack gap={2}>
            <Heading level={3}>Preparo</Heading>
            {preparos.map((preparo) => (
              <VStack key={preparo.receitaId} gap={1}>
                <Text weight="semibold">
                  {preparo.nome}
                  {rotuloTempo(preparo.tempoPreparoMin) ? ` · ${rotuloTempo(preparo.tempoPreparoMin)}` : ""}
                </Text>
                {preparo.modoPreparo ? <Text color="secondary">{preparo.modoPreparo}</Text> : null}
              </VStack>
            ))}
          </VStack>
        ) : null}
      </VStack>
    </Drawer>
  )
}
