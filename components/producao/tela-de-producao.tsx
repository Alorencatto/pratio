"use client"

import { AcoesDeEtiquetaDePedido } from "@/components/pedidos/acoes-de-etiqueta-de-pedido"
import { useState, type ReactNode } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { tituloCurtoDaProducao } from "@/lib/domain/producao-compras"
import type { CartaoDoQuadroDeProducao } from "@/lib/domain/producao-quadro"
import { formatarReais } from "@/lib/domain/rotulos"

import { AcaoGerarLista } from "./acao-gerar-lista"
import { AcaoGerarOrdensPeriodo } from "./acao-gerar-ordens-periodo"
import { AcaoImprimirProducao } from "./acao-imprimir-producao"
import { AcaoModoFoco } from "./acao-modo-foco"
import { FiltrosDeProducao } from "./filtros-de-producao"
import { NecessidadesPorCategoria } from "./necessidades-por-categoria"
import { PainelDetalheProduto } from "./painel-detalhe-produto"
import { ProdutosPlanejados } from "./produtos-planejados"
import { QuadroPorDia } from "./quadro-por-dia"
import type { DadosDeProducao } from "./tipos"

/**
 * Produção planejada do período e o que comprar (RF-502 a RF-505 / #144, #145).
 *
 * Largura (#144 item 7): `contentWidth="100%"` para usar toda a área útil no desktop.
 * A grade principal × compras e o quadro por dia usam CSS (ADR 0067), não `useMediaQuery`.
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
  const [visao, setVisao] = useState<"dia" | "produto">("dia")
  const [cartaoSelecionado, setCartaoSelecionado] = useState<CartaoDoQuadroDeProducao | null>(null)
  const { periodo } = dados
  const semPedidos = dados.produtos.length === 0 && dados.necessidades.length === 0
  const semProducao = dados.produtos.length === 0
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
            <HStack gap={2} wrap="wrap" vAlign="end">
              {periodo.de === periodo.ate ? (
                <AcaoModoFoco
                  data={periodo.de}
                  incluirPendentes={periodo.incluirPendentes}
                  desabilitado={semProducao}
                />
              ) : null}
              {dados.podeGerarOrdensDoPeriodo ? (
                <AcaoGerarOrdensPeriodo periodo={periodo} desabilitado={semProducao} />
              ) : null}
              <AcaoImprimirProducao periodo={periodo} desabilitado={semProducao} />
              <AcoesDeEtiquetaDePedido data={periodo.de === periodo.ate ? periodo.de : hoje} />
              <AcaoGerarLista periodo={periodo} desabilitado={semPedidos} />
            </HStack>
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
                  <HStack gap={3} vAlign="center" wrap="wrap">
                    <StackItem size="fill">
                      <Heading level={2}>O que produzir</Heading>
                    </StackItem>
                    <SegmentedControl
                      label="Visão de produção"
                      value={visao}
                      onChange={(valor) => setVisao(valor as "dia" | "produto")}
                      size="sm"
                    >
                      <SegmentedControlItem value="dia" label="Por dia" />
                      <SegmentedControlItem value="produto" label="Por produto" />
                    </SegmentedControl>
                  </HStack>

                  {visao === "dia" ? (
                    <QuadroPorDia
                      key={`${periodo.de}-${periodo.ate}-${periodo.incluirPendentes}`}
                      colunas={dados.quadro}
                      podeMarcar={Boolean(dados.podeMarcarProducao)}
                      incluirPendentes={periodo.incluirPendentes}
                      onSelecionarCartao={setCartaoSelecionado}
                    />
                  ) : (
                    <ProdutosPlanejados
                      produtos={dados.produtos}
                      datas={dados.quadro.map((c) => c.data)}
                      celular={celular}
                    />
                  )}
                </VStack>
                <VStack gap={3} className="pratio-producao-compras">
                  <Heading level={2}>O que comprar</Heading>
                  {dados.custoDeComprasCentavos === undefined ? null : (
                    <VStack gap={1}>
                      {dados.custoDaReposicaoCentavos && dados.custoDaReposicaoCentavos > 0 ? (
                        <>
                          <Text color="secondary">
                            {`Custo da produção: ${formatarReais(dados.custoDaProducaoCentavos ?? 0)} · Reposição do mínimo: ${formatarReais(dados.custoDaReposicaoCentavos)}`}
                          </Text>
                          <Text color="secondary">
                            {`Total: ${formatarReais(dados.custoDeComprasCentavos)}, em embalagens inteiras.`}
                          </Text>
                        </>
                      ) : (
                        <Text color="secondary">
                          {`Custo estimado das compras: ${formatarReais(dados.custoDeComprasCentavos)}, em embalagens inteiras.`}
                        </Text>
                      )}
                    </VStack>
                  )}
                  <NecessidadesPorCategoria necessidades={dados.necessidades} celular={celular} />
                </VStack>
              </section>
            )}

            <PainelDetalheProduto
              cartao={cartaoSelecionado}
              fichaTecnica={cartaoSelecionado ? dados.fichasTecnicas[cartaoSelecionado.produtoId] : undefined}
              onFechar={() => setCartaoSelecionado(null)}
            />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
