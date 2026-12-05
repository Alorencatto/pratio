"use client"

import type { ReactNode } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { tituloCurtoDaProducao } from "@/lib/domain/producao-compras"
import { formatarReais } from "@/lib/domain/rotulos"

import { AcaoGerarLista } from "./acao-gerar-lista"
import { FiltrosDeProducao } from "./filtros-de-producao"
import { NecessidadesPorCategoria } from "./necessidades-por-categoria"
import { ProdutosPlanejados } from "./produtos-planejados"
import type { DadosDeProducao } from "./tipos"

/**
 * Produção planejada do período e o que comprar (RF-502 a RF-504 / #144).
 *
 * Largura (#144 item 7): a captura do UX (~735 px) vinha do `contentWidth={1120}`
 * centralizando/limitando a coluna dentro do AppShell (side nav ~260 px + gutters).
 * A 1280 px a área útil do LayoutContent fica ~1020 px; o número 1120 não a preenche
 * em viewports maiores e reforça faixas vazias. Seguimos o kanban: `contentWidth="100%"`.
 * A grade principal × compras usa CSS (ADR 0067), não `useMediaQuery`.
 */
export function TelaDeProducao({
  dados,
  hoje,
  ordem,
}: {
  dados: DadosDeProducao
  hoje: ISODateString
  ordem?: ReactNode
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const { periodo } = dados
  const semPedidos = dados.produtos.length === 0 && dados.necessidades.length === 0
  const titulo = tituloCurtoDaProducao(periodo, hoje, {
    unidades: dados.unidades,
    pedidos: dados.pedidos,
  })

  return (
    <Layout
      contentWidth="100%"
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="end" wrap="wrap">
            <StackItem size="fill">
              <VStack gap={1}>
                <Heading level={1}>{titulo}</Heading>
                <Text color="secondary">
                  {dados.custoEstimadoCentavos === undefined
                    ? "Necessidade planejada pelos pedidos do período."
                    : `Necessidade planejada · custo de produção estimado ${formatarReais(dados.custoEstimadoCentavos)}.`}
                </Text>
              </VStack>
            </StackItem>
            <AcaoGerarLista periodo={periodo} desabilitado={semPedidos} />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <FiltrosDeProducao periodo={periodo} hoje={hoje} />
            {ordem}

            {periodo.incluirPendentes ? (
              <Banner
                status="warning"
                title="Pedidos pendentes incluídos"
                description="Estes números contam pedidos que ainda não foram confirmados e podem mudar."
                collapsible={false}
              />
            ) : null}

            {semPedidos ? (
              <EmptyState
                title="Nenhum pedido neste período"
                description="Lance um pedido com data de entrega no período para ver o que produzir e comprar."
                actions={<Button label="Novo pedido" href="/pedidos/novo" variant="primary" size="lg" />}
              />
            ) : (
              <section className="pratio-producao-corpo" aria-label="Produção e compras do período">
                <VStack gap={3} className="pratio-producao-principal">
                  <Heading level={2}>O que produzir</Heading>
                  <ProdutosPlanejados produtos={dados.produtos} celular={celular} />
                </VStack>
                <VStack gap={3} className="pratio-producao-compras">
                  <Heading level={2}>O que comprar</Heading>
                  {dados.custoDeComprasCentavos === undefined ? null : (
                    <Text color="secondary">
                      {`Custo estimado das compras: ${formatarReais(dados.custoDeComprasCentavos)}, em embalagens inteiras.`}
                    </Text>
                  )}
                  <NecessidadesPorCategoria necessidades={dados.necessidades} celular={celular} />
                </VStack>
              </section>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
