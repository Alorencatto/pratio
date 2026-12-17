"use client"

import { Drawer } from "@astryxdesign/core/Drawer"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

import { PreparoDaFichaView } from "../preparo-da-ficha"

const QUANTIDADE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Ficha técnica em gaveta no modo foco (#150, #194): por unidade, total do dia e modo de preparo. */
export function FichaNoFoco({
  nome,
  quantidadePlanejada,
  ficha,
  aberta,
  aoFechar,
}: {
  nome: string
  quantidadePlanejada: number
  ficha: FichaTecnicaDoProduto | undefined
  aberta: boolean
  aoFechar: () => void
}) {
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
        <Heading level={3}>Por unidade</Heading>
        {ficha && ficha.itens.length > 0 ? (
          <List hasDividers density="compact">
            {ficha.itens.map((item, indice) => (
              <ListItem
                key={`${item.tipo}-${item.nome}-${indice}`}
                label={item.nome}
                description={item.tipo === "RECEITA" ? "Receita" : "Insumo"}
                endContent={
                  <Text weight="semibold">
                    {QUANTIDADE.format(item.quantidade)} {item.unidade.toLowerCase()}
                  </Text>
                }
              />
            ))}
          </List>
        ) : (
          <Text color="secondary">Produto sem ficha técnica cadastrada.</Text>
        )}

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

        {ficha ? <PreparoDaFichaView preparos={ficha.preparos} /> : null}
      </VStack>
    </Drawer>
  )
}
