"use client"

import type { ReactNode } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { descreverPeriodo } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"

import { AcaoGerarLista } from "./acao-gerar-lista"
import { FiltrosDeProducao } from "./filtros-de-producao"
import { NecessidadesPorCategoria } from "./necessidades-por-categoria"
import { ProdutosPlanejados } from "./produtos-planejados"
import type { DadosDeProducao } from "./tipos"

/** Produção planejada do período e o que comprar (RF-502 a RF-504). Texto sempre "necessidade planejada". */
export function TelaDeProducao({ dados, ordem }: { dados: DadosDeProducao; ordem?: ReactNode }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const { periodo } = dados
  const semNecessidade = dados.produtos.length === 0 && dados.necessidades.length === 0

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="end" wrap="wrap">
            <StackItem size="fill">
              <VStack gap={1}>
                <Heading level={1}>Produção</Heading>
                <Text color="secondary">
                  {`Necessidade planejada de ${descreverPeriodo({ periodo })}: ${dados.pedidos} ${dados.pedidos === 1 ? "pedido" : "pedidos"}, ${dados.unidades} un.`}
                  {dados.custoEstimadoCentavos === undefined ? "" : ` Custo de produção estimado: ${formatarReais(dados.custoEstimadoCentavos)}.`}
                </Text>
              </VStack>
            </StackItem>
            <AcaoGerarLista periodo={periodo} desabilitado={semNecessidade} />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <FiltrosDeProducao periodo={periodo} />
            {ordem}

            {periodo.incluirPendentes ? (
              <Banner
                status="warning"
                title="Pedidos pendentes incluídos"
                description="Estes números contam pedidos que ainda não foram confirmados e podem mudar."
                collapsible={false}
              />
            ) : null}

            <VStack gap={3}>
              <Heading level={2}>O que produzir</Heading>
              <ProdutosPlanejados produtos={dados.produtos} celular={celular} />
            </VStack>
            <VStack gap={3}>
              <Heading level={2}>O que comprar</Heading>
              {dados.custoDeComprasCentavos === undefined ? null : (
                <Text color="secondary">{`Custo estimado das compras: ${formatarReais(dados.custoDeComprasCentavos)}, em embalagens inteiras.`}</Text>
              )}
              <NecessidadesPorCategoria necessidades={dados.necessidades} celular={celular} />
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  )
}
