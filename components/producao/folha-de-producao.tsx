import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { dataBrasileira, descreverPeriodo, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"
import { tituloCurtoDaProducao } from "@/lib/domain/producao-compras"
import {
  descreverPedidoNaFolha,
  type FolhaDeProducao,
} from "@/lib/domain/producao-impressao"
import { formatarReais } from "@/lib/domain/rotulos"

import { PreparoPorReceita } from "./preparo-por-receita"

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/**
 * Conteúdo da folha de impressão (RF-511 / #194): uma coluna, densa, sem chrome.
 * Custo só aparece quando veio na folha (D50). Ficha escalada e preparo opcional.
 */
export function FolhaDeProducaoView({
  folha,
  periodo,
  hoje,
  incluirPendentes,
  preparosPorReceita = [],
}: {
  folha: FolhaDeProducao
  periodo: { de: ISODateString; ate: ISODateString }
  hoje: ISODateString
  incluirPendentes: boolean
  preparosPorReceita?: PreparoConsolidado[]
}) {
  const titulo = tituloCurtoDaProducao(periodo, hoje, {
    unidades: folha.totalUnidades,
    pedidos: folha.pedidosDistintos,
  })

  if (folha.dias.length === 0) {
    return (
      <EmptyState
        title="Sem produção neste período"
        description="Volte à Produção e escolha um período com pedidos."
      />
    )
  }

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1}>{titulo}</Heading>
        <Text color="secondary">
          Período {descreverPeriodo({ periodo })}
          {incluirPendentes ? " · pedidos pendentes incluídos" : ""}
          {folha.custoEstimadoCentavos === undefined
            ? ""
            : ` · custo estimado ${formatarReais(folha.custoEstimadoCentavos)}`}
        </Text>
      </VStack>

      {preparosPorReceita.length > 0 ? (
        <section aria-label="Preparo por receita">
          <VStack gap={2}>
            <Heading level={2}>Por receita</Heading>
            <PreparoPorReceita preparos={preparosPorReceita} />
          </VStack>
        </section>
      ) : null}

      {folha.dias.map((dia) => (
        <section key={dia.data} aria-label={`Produção de ${dataBrasileira(dia.data)}`}>
          <VStack gap={3}>
            {folha.dias.length > 1 || periodo.de !== periodo.ate ? (
              <Heading level={2}>
                {dataBrasileira(dia.data)} · {quantidade.format(dia.totalUnidades)}{" "}
                {dia.totalUnidades === 1 ? "unidade" : "unidades"}
              </Heading>
            ) : null}

            {dia.produtos.map((produto) => (
              <VStack key={`${dia.data}-${produto.produtoId}`} gap={2}>
                <Heading level={3}>
                  {produto.nome} — {quantidade.format(produto.quantidade)} un
                  {produto.custoEstimadoCentavos === undefined
                    ? ""
                    : ` · ${formatarReais(produto.custoEstimadoCentavos)}`}
                </Heading>
                {produto.pedidos.length > 0 ? (
                  <List hasDividers density="compact">
                    {produto.pedidos.map((pedido) => (
                      <ListItem
                        key={pedido.id}
                        label={descreverPedidoNaFolha(pedido)}
                      />
                    ))}
                  </List>
                ) : (
                  <Text color="secondary">Sem pedidos de origem listados.</Text>
                )}
                {produto.insumos.length > 0 ? (
                  <VStack gap={1}>
                    <Text weight="semibold">Insumos</Text>
                    <List hasDividers density="compact">
                      {produto.insumos.map((insumo, indice) => (
                        <ListItem
                          key={`${insumo.nome}-${indice}`}
                          label={insumo.nome}
                          endContent={
                            <Text weight="semibold">
                              {formatarQuantidade(
                                insumo.quantidade,
                                insumo.unidade as "G" | "ML" | "UN",
                              )}
                            </Text>
                          }
                        />
                      ))}
                    </List>
                  </VStack>
                ) : null}
                {produto.preparos.length > 0 ? (
                  <VStack gap={1}>
                    <Text weight="semibold">Preparo</Text>
                    {produto.preparos.map((preparo, indice) => (
                      <VStack key={`${preparo.nome}-${indice}`} gap={1}>
                        <Text>
                          {preparo.nome}
                          {preparo.tempoPreparoMin !== null
                            ? ` · ${quantidade.format(preparo.tempoPreparoMin)} min`
                            : ""}
                        </Text>
                        {preparo.modoPreparo ? (
                          <Text color="secondary">{preparo.modoPreparo}</Text>
                        ) : null}
                      </VStack>
                    ))}
                  </VStack>
                ) : null}
              </VStack>
            ))}
          </VStack>
        </section>
      ))}
    </VStack>
  )
}
