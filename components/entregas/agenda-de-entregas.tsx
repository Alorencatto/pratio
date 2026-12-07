"use client"

import { AcoesDeEtiquetaDePedido } from "@/components/pedidos/acoes-de-etiqueta-de-pedido"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { LegendaDeStatus } from "@/components/comuns/legenda-de-status"
import { somarDias, type ISODateString } from "@/lib/domain/datas"
import type { GrupoJanelaEntregas, ItemEntregaAgenda, ResumoEntregasDoDia } from "@/lib/domain/entregas"
import { dataAmigavel, formatarReais } from "@/lib/domain/rotulos"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { aplicarParcial, consultar } from "@/lib/http/cliente"

import { CartaoItemEntrega } from "./cartao-item-entrega"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export interface AgendaEntregasDados {
  data: ISODateString
  taxaEntregaPadraoCentavos: number
  resumo: ResumoEntregasDoDia
  grupos: GrupoJanelaEntregas[]
  itens: ItemEntregaAgenda[]
}

const LEGENDA_PEDIDO = [
  { variant: "warning" as const, label: "Pendente", descricao: "Aguardando confirmação" },
  { variant: "accent" as const, label: "Em andamento", descricao: "Confirmado até saiu para entrega" },
  { variant: "success" as const, label: "Entregue", descricao: "Pedido concluído" },
  { variant: "error" as const, label: "Cancelado", descricao: "Pedido cancelado" },
]

const LEGENDA_ENTREGA = [
  { variant: "warning" as const, label: "Aguardando saída", descricao: "Ainda não saiu" },
  { variant: "accent" as const, label: "Em rota", descricao: "Saiu para entrega" },
  { variant: "success" as const, label: "Entregue", descricao: "Entrega concluída" },
  { variant: "error" as const, label: "Não entregue", descricao: "Falha na entrega" },
]

export function AgendaDeEntregas({
  inicial, hoje, papel,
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
      setAgenda(await consultar<AgendaEntregasDados>(`/api/v1/entregas?data=${encodeURIComponent(novaData)}`))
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
      await aplicarParcial(`/api/v1/entregas/${item.entregaId ?? item.pedidoId}`, { status: novoStatus })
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
                {agenda.taxaEntregaPadraoCentavos > 0 ? formatarReais(agenda.taxaEntregaPadraoCentavos) : "Grátis"}
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap" vAlign="end">
              {papel !== "ENTREGADOR" || agenda.data === hoje ? <AcoesDeEtiquetaDePedido data={agenda.data} somenteEntregas /> : null}
              <Button label="Anterior" variant="secondary" size="sm" isDisabled={carregando} onClick={() => void carregarData(somarDias(agenda.data, -1))} />
              <DateInput label="Data" value={agenda.data as DataAstryx} onChange={(v) => v && void carregarData(v as ISODateString)} presentation="adaptive-bottom-sheet" />
              <Button label="Próximo" variant="secondary" size="sm" isDisabled={carregando} onClick={() => void carregarData(somarDias(agenda.data, 1))} />
              {agenda.data !== hoje ? (
                <Button label="Hoje" variant="ghost" size="sm" isDisabled={carregando} onClick={() => void carregarData(hoje)} />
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
                endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => void carregarData(agenda.data)} />}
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

            {agenda.grupos.length > 0 ? (
              <VStack gap={3}>
                <LegendaDeStatus titulo="Legenda do pedido" itens={LEGENDA_PEDIDO} />
                <LegendaDeStatus titulo="Legenda da entrega" itens={LEGENDA_ENTREGA} />
              </VStack>
            ) : null}

            {carregando ? <Text color="secondary">Carregando agenda…</Text> : null}

            {agenda.grupos.length === 0 ? (
              <EmptyState
                title="Nenhuma entrega para esta data"
                description="Pedidos com retirada ou cancelados não aparecem na agenda de entregas."
                actions={papel !== "ENTREGADOR" ? <Button label="Ver pedidos" variant="secondary" href="/pedidos" /> : undefined}
              />
            ) : (
              agenda.grupos.map((grupo) => (
                <VStack key={grupo.chave} gap={3}>
                  <Heading level={2}>{grupo.rotulo} ({grupo.total})</Heading>
                  {grupo.bairros.map((blocoBairro) => (
                    <Card key={`${grupo.chave}-${blocoBairro.bairro}`}>
                      <VStack gap={3}>
                        <Heading level={3}>{blocoBairro.bairro} ({blocoBairro.itens.length})</Heading>
                        {blocoBairro.itens.map((item) => (
                          <CartaoItemEntrega
                            key={item.pedidoId}
                            item={item}
                            papel={papel}
                            ocupado={ocupadoId === item.pedidoId}
                            onStatus={(alvo, status) => void atualizarStatus(alvo, status)}
                          />
                        ))}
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
