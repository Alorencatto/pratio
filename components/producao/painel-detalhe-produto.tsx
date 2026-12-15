"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Drawer } from "@astryxdesign/core/Drawer"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { ProgressBar } from "@astryxdesign/core/ProgressBar"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { dataBrasileira, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { CartaoDoQuadroDeProducao } from "@/lib/domain/producao-quadro"
import { ROTULO_STATUS_PEDIDO, formatarReais } from "@/lib/domain/rotulos"
import type { FichaTecnicaDoProduto } from "@/lib/services/producao"

const QUANTIDADE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Painel lateral com pedidos de origem, ficha técnica e insumos do cartão selecionado (RF-502/RF-505, #145). */
export function PainelDetalheProduto({
  cartao,
  fichaTecnica,
  onFechar,
}: {
  cartao: CartaoDoQuadroDeProducao | null
  fichaTecnica: FichaTecnicaDoProduto | undefined
  onFechar: () => void
}) {
  return (
    <Drawer
      isOpen={Boolean(cartao)}
      onOpenChange={(aberto) => {
        if (!aberto) onFechar()
      }}
      label={cartao ? `${cartao.nome} em ${dataBrasileira(cartao.data)}` : "Detalhes do produto"}
      side="end"
      width={440}
      padding={5}
    >
      {cartao ? (
        <VStack gap={5}>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <StackItem size="fill">
                <Heading level={2}>{cartao.nome}</Heading>
              </StackItem>
              <Badge label={`${QUANTIDADE.format(cartao.quantidadePlanejada)} un`} variant="neutral" />
            </HStack>
            <Text color="secondary">
              Entrega em {dataBrasileira(cartao.data)}
              {cartao.custoEstimadoCentavos !== undefined ? ` · ${formatarReais(cartao.custoEstimadoCentavos)}` : ""}
            </Text>
            <ProgressBar
              label={cartao.textoProgresso}
              value={Math.min(cartao.quantidadeConcluida, cartao.quantidadePlanejada)}
              max={Math.max(1, cartao.quantidadePlanejada)}
              variant={cartao.quantidadeConcluida >= cartao.quantidadePlanejada ? "success" : "accent"}
            />
          </VStack>

          <VStack gap={2}>
            <Heading level={3}>Pedidos de origem</Heading>
            <List hasDividers density="compact">
              {cartao.pedidos.map((pedido) => (
                <ListItem
                  key={pedido.id}
                  href={`/pedidos/${pedido.id}`}
                  label={`Pedido #${pedido.numero}${pedido.clienteNome ? ` · ${pedido.clienteNome}` : ""}`}
                  description={ROTULO_STATUS_PEDIDO[pedido.status] ?? pedido.status}
                  endContent={<Text weight="semibold">{QUANTIDADE.format(pedido.quantidade)} un</Text>}
                />
              ))}
            </List>
          </VStack>

          <VStack gap={2}>
            <Heading level={3}>Ficha técnica (por unidade)</Heading>
            {fichaTecnica && fichaTecnica.itens.length > 0 ? (
              <List hasDividers density="compact">
                {fichaTecnica.itens.map((item, indice) => (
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
          </VStack>

          <VStack gap={2}>
            <Heading level={3}>
              Insumos para {QUANTIDADE.format(cartao.quantidadePlanejada)}{" "}
              {cartao.quantidadePlanejada === 1 ? "unidade" : "unidades"}
            </Heading>
            {fichaTecnica && fichaTecnica.insumos.length > 0 ? (
              <List hasDividers density="compact">
                {fichaTecnica.insumos.map((insumo) => (
                  <ListItem
                    key={insumo.insumoId}
                    label={insumo.nome}
                    endContent={
                      <Text weight="semibold">
                        {formatarQuantidade(insumo.quantidadePorUnidade * cartao.quantidadePlanejada, insumo.unidade)}
                      </Text>
                    }
                  />
                ))}
              </List>
            ) : (
              <Text color="secondary">Nenhum insumo calculado para este produto.</Text>
            )}
          </VStack>

          {fichaTecnica && fichaTecnica.preparos.length > 0 ? (
            <VStack gap={2}>
              <Heading level={3}>Preparo</Heading>
              {fichaTecnica.preparos.map((preparo) => (
                <VStack key={preparo.receitaId} gap={1}>
                  <Text weight="semibold">
                    {preparo.nome}
                    {preparo.tempoPreparoMin !== null
                      ? ` · ${QUANTIDADE.format(preparo.tempoPreparoMin)} min`
                      : ""}
                  </Text>
                  {preparo.modoPreparo ? <Text color="secondary">{preparo.modoPreparo}</Text> : null}
                </VStack>
              ))}
            </VStack>
          ) : null}

          <HStack>
            <Button label="Fechar" variant="secondary" onClick={onFechar} />
          </HStack>
        </VStack>
      ) : null}
    </Drawer>
  )
}
