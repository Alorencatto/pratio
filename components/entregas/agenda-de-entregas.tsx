"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { somarDias, type ISODateString } from "@/lib/domain/datas"
import type { GrupoJanelaEntregas, ItemEntregaAgenda, ResumoEntregasDoDia } from "@/lib/domain/entregas"
import {
  corDoStatus,
  corDoStatusEntrega,
  dataAmigavel,
  formatarReais,
  ROTULO_STATUS_ENTREGA,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import { podeTransicionar } from "@/lib/domain/status-pedido"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { aplicarParcial, consultar } from "@/lib/http/cliente"
import { formatarTelefoneBR } from "@/lib/domain/telefone"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export interface AgendaEntregasDados {
  data: ISODateString
  taxaEntregaPadraoCentavos: number
  resumo: ResumoEntregasDoDia
  grupos: GrupoJanelaEntregas[]
  itens: ItemEntregaAgenda[]
}

export function AgendaDeEntregas({
  inicial,
  hoje,
  papel,
}: {
  inicial: AgendaEntregasDados
  hoje: ISODateString
  papel: PapelMembro
}) {
  const [agenda, setAgenda] = useState<AgendaEntregasDados>(inicial)
  const [carregando, setCarregando] = useState(false)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [erro, setErro] = useState("")

  async function carregarData(novaData: ISODateString) {
    setCarregando(true)
    setErro("")
    try {
      const dados = await consultar<AgendaEntregasDados>(
        `/api/v1/entregas?data=${encodeURIComponent(novaData)}`,
      )
      setAgenda(dados)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a agenda de entregas.")
    } finally {
      setCarregando(false)
    }
  }

  async function atualizarStatus(item: ItemEntregaAgenda, novoStatus: "EM_ROTA" | "ENTREGUE") {
    setOcupadoId(item.pedidoId)
    setErro("")
    try {
      const destino = item.entregaId ?? item.pedidoId
      await aplicarParcial(`/api/v1/entregas/${destino}`, { status: novoStatus })
      await carregarData(agenda.data)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível atualizar a entrega.")
    } finally {
      setOcupadoId(null)
    }
  }

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} wrap="wrap" vAlign="center" hAlign="between">
            <VStack gap={1}>
              <Heading level={1}>Entregas do dia</Heading>
              <Text type="supporting">
                {dataAmigavel(agenda.data, hoje)} · Taxa fixa padrão:{" "}
                {agenda.taxaEntregaPadraoCentavos > 0
                  ? formatarReais(agenda.taxaEntregaPadraoCentavos)
                  : "Grátis"}
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap" vAlign="end">
              <Button
                label="Anterior"
                variant="secondary"
                size="sm"
                isDisabled={carregando}
                onClick={() => void carregarData(somarDias(agenda.data, -1))}
              />
              <DateInput
                label="Data"
                value={agenda.data as DataAstryx}
                onChange={(v) => v && void carregarData(v as ISODateString)}
                presentation="adaptive-bottom-sheet"
              />
              <Button
                label="Próximo"
                variant="secondary"
                size="sm"
                isDisabled={carregando}
                onClick={() => void carregarData(somarDias(agenda.data, 1))}
              />
              {agenda.data !== hoje ? (
                <Button
                  label="Hoje"
                  variant="ghost"
                  size="sm"
                  isDisabled={carregando}
                  onClick={() => void carregarData(hoje)}
                />
              ) : null}
            </HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? (
              <Banner
                status="error"
                title="Não foi possível atualizar as entregas"
                description={erro}
                collapsible={false}
                endContent={
                  <Button
                    label="Tentar de novo"
                    variant="secondary"
                    onClick={() => void carregarData(agenda.data)}
                  />
                }
              />
            ) : null}

            <Card>
              <HStack gap={4} wrap="wrap">
                <Text>Total: {agenda.resumo.total}</Text>
                <Text>Aguardando: {agenda.resumo.aguardando}</Text>
                <Text>Em rota: {agenda.resumo.emRota}</Text>
                <Text>Entregues: {agenda.resumo.entregues}</Text>
              </HStack>
            </Card>

            {carregando ? <Text color="secondary">Carregando agenda…</Text> : null}

            {agenda.grupos.length === 0 ? (
              <EmptyState
                title="Nenhuma entrega para esta data"
                description="Pedidos com retirada ou cancelados não aparecem na agenda de entregas."
                actions={
                  papel !== "ENTREGADOR" ? (
                    <Button label="Ver pedidos" variant="secondary" href="/pedidos" />
                  ) : undefined
                }
              />
            ) : (
              agenda.grupos.map((grupo) => (
                <VStack key={grupo.chave} gap={3}>
                  <Heading level={2}>
                    {grupo.rotulo} ({grupo.total})
                  </Heading>

                  {grupo.bairros.map((blocoBairro) => (
                    <Card key={`${grupo.chave}-${blocoBairro.bairro}`}>
                      <VStack gap={3}>
                        <Heading level={3}>
                          {blocoBairro.bairro} ({blocoBairro.itens.length})
                        </Heading>

                        {blocoBairro.itens.map((item) => {
                          const podeSair = podeTransicionar(
                            item.statusPedido,
                            "SAIU_PARA_ENTREGA",
                            "ENTREGA",
                            papel,
                          ).ok
                          const podeEntregar = podeTransicionar(
                            item.statusPedido,
                            "ENTREGUE",
                            "ENTREGA",
                            papel,
                          ).ok
                          const telLimpo = item.cliente.telefone.replace(/\D/g, "")

                          return (
                            <Card key={item.pedidoId}>
                              <VStack gap={2}>
                                <HStack gap={2} wrap="wrap" vAlign="center" hAlign="between">
                                  <HStack gap={2} wrap="wrap" vAlign="center">
                                    <Link href={`/pedidos/${item.pedidoId}`}>
                                      Pedido #{item.numero}
                                    </Link>
                                    <Text>· {item.cliente.nome}</Text>
                                  </HStack>
                                  <HStack gap={2} wrap="wrap">
                                    <StatusDot
                                      variant={corDoStatus(item.statusPedido)}
                                      label={ROTULO_STATUS_PEDIDO[item.statusPedido]}
                                    />
                                    <StatusDot
                                      variant={corDoStatusEntrega(item.statusEntrega)}
                                      label={ROTULO_STATUS_ENTREGA[item.statusEntrega]}
                                    />
                                  </HStack>
                                </HStack>

                                <Text>{item.enderecoResumo || "Endereço não informado"}</Text>
                                <Text type="supporting">
                                  Itens: {item.itensResumo} · Taxa:{" "}
                                  {item.taxaEntregaCentavos > 0
                                    ? formatarReais(item.taxaEntregaCentavos)
                                    : "Grátis"}{" "}
                                  · Total: {formatarReais(item.totalCentavos)}
                                </Text>
                                {item.observacaoEntrega ? (
                                  <Text type="supporting">
                                    Obs. entrega: {item.observacaoEntrega}
                                  </Text>
                                ) : null}
                                {item.observacaoPedido ? (
                                  <Text type="supporting">
                                    Obs. pedido: {item.observacaoPedido}
                                  </Text>
                                ) : null}

                                <HStack gap={2} wrap="wrap" vAlign="center">
                                  <Link href={`tel:${item.cliente.telefone}`}>
                                    Ligar ({formatarTelefoneBR(item.cliente.telefone)})
                                  </Link>
                                  {telLimpo ? (
                                    <Link href={`https://wa.me/${telLimpo}`} target="_blank">
                                      WhatsApp
                                    </Link>
                                  ) : null}
                                  {item.linkMapa ? (
                                    <Link href={item.linkMapa} target="_blank">
                                      Abrir mapa
                                    </Link>
                                  ) : null}
                                  {podeSair ? (
                                    <Button
                                      label="Saiu para entrega"
                                      variant="secondary"
                                      size="sm"
                                      isLoading={ocupadoId === item.pedidoId}
                                      onClick={() => void atualizarStatus(item, "EM_ROTA")}
                                    />
                                  ) : null}
                                  {podeEntregar ? (
                                    <Button
                                      label="Marcar entregue"
                                      variant="primary"
                                      size="sm"
                                      isLoading={ocupadoId === item.pedidoId}
                                      onClick={() => void atualizarStatus(item, "ENTREGUE")}
                                    />
                                  ) : null}
                                </HStack>
                              </VStack>
                            </Card>
                          )
                        })}
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              ))
            )}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
