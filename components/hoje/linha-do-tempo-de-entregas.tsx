"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import {
  montarLinhaDoTempoDeEntregas,
  type CartaoNaLinhaDoTempo,
  type PedidoParaLinhaDoTempo,
} from "@/lib/domain/hoje-linha-do-tempo"
import { corDoStatus, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"

import { SecaoDoPainel } from "./secao-do-painel"

function varianteDoBadge(
  status: PedidoParaLinhaDoTempo["status"],
): "warning" | "success" | "error" | "info" | "neutral" {
  const cor = corDoStatus(status)
  if (cor === "warning") return "warning"
  if (cor === "success") return "success"
  if (cor === "error") return "error"
  if (cor === "accent") return "info"
  return "neutral"
}

function BadgeDoStatus({ status }: { status: PedidoParaLinhaDoTempo["status"] }) {
  return <Badge label={ROTULO_STATUS_PEDIDO[status]} variant={varianteDoBadge(status)} />
}

function ItemSemHorario({ pedido }: { pedido: PedidoParaLinhaDoTempo }) {
  return (
    <ListItem
      href={`/pedidos/${pedido.id}`}
      label={`#${pedido.numero} · ${pedido.cliente}`}
      description={pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"}
      endContent={<BadgeDoStatus status={pedido.status} />}
    />
  )
}

function ListaPorHorario({
  comHorario,
  semHorario,
}: {
  comHorario: CartaoNaLinhaDoTempo[]
  semHorario: PedidoParaLinhaDoTempo[]
}) {
  const ordenados = [...comHorario].sort(
    (a, b) => a.inicioMinutos - b.inicioMinutos || a.numero - b.numero,
  )
  return (
    <VStack gap={3}>
      {ordenados.length > 0 ? (
        <List hasDividers density="compact">
          {ordenados.map((pedido) => (
            <ListItem
              key={pedido.id}
              href={`/pedidos/${pedido.id}`}
              label={`#${pedido.numero} · ${pedido.cliente}`}
              description={[
                pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada",
                pedido.rotuloHorario,
              ].join(" · ")}
              endContent={<BadgeDoStatus status={pedido.status} />}
            />
          ))}
        </List>
      ) : null}
      {semHorario.length > 0 ? (
        <VStack gap={2}>
          <Heading level={3}>Sem horário</Heading>
          <List hasDividers density="compact">
            {semHorario.map((pedido) => (
              <ItemSemHorario key={pedido.id} pedido={pedido} />
            ))}
          </List>
        </VStack>
      ) : null}
    </VStack>
  )
}

function TimelineDesktop({
  comHorario,
  semHorario,
  marcas,
  totalFaixas,
}: {
  comHorario: CartaoNaLinhaDoTempo[]
  semHorario: PedidoParaLinhaDoTempo[]
  marcas: ReturnType<typeof montarLinhaDoTempoDeEntregas>["marcas"]
  totalFaixas: number
}) {
  return (
    <VStack gap={3}>
      <VStack
        className="pratio-timeline"
        gap={2}
        style={{ ["--pratio-timeline-faixas" as string]: String(Math.max(totalFaixas, 1)) }}
      >
        <VStack className="pratio-timeline-eixo" gap={0} aria-hidden="true">
          {marcas.map((marca) => (
            <Text
              key={marca.minutos}
              className="pratio-timeline-marca"
              style={{ left: `${marca.percentual}%` }}
              color="secondary"
            >
              {marca.rotulo}
            </Text>
          ))}
        </VStack>
        <VStack className="pratio-timeline-faixa" gap={0}>
          {comHorario.map((pedido) => (
            <Card
              key={pedido.id}
              className="pratio-timeline-cartao"
              padding={2}
              style={{
                left: `${pedido.esquerdaPercentual}%`,
                width: `${pedido.larguraPercentual}%`,
                top: `calc(${pedido.faixa} * (var(--pratio-timeline-row) + var(--pratio-timeline-gap)))`,
              }}
            >
              <VStack gap={1}>
                <Button
                  label={`#${pedido.numero} · ${pedido.cliente}`}
                  href={`/pedidos/${pedido.id}`}
                  variant="ghost"
                  size="sm"
                />
                <Text color="secondary">
                  {pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"} · {pedido.rotuloHorario}
                </Text>
                <BadgeDoStatus status={pedido.status} />
              </VStack>
            </Card>
          ))}
        </VStack>
      </VStack>

      {semHorario.length > 0 ? (
        <VStack gap={2}>
          <Heading level={3}>Sem horário</Heading>
          <List hasDividers density="compact">
            {semHorario.map((pedido) => (
              <ItemSemHorario key={pedido.id} pedido={pedido} />
            ))}
          </List>
        </VStack>
      ) : null}
    </VStack>
  )
}

/**
 * Linha do tempo das entregas/retiradas do dia (#149).
 * Desktop: eixo nas janelas reais, faixas para sobreposição.
 * Celular (≤768 px): lista por horário, sem rolagem horizontal.
 * Mantém atalho para a agenda operacional em /entregas (não duplica RF-603).
 */
export function LinhaDoTempoDeEntregas({
  pedidos,
  titulo,
}: {
  pedidos: PedidoParaLinhaDoTempo[]
  titulo: string
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const linha = montarLinhaDoTempoDeEntregas(pedidos)

  return (
    <SecaoDoPainel
      titulo={titulo}
      apoio={
        pedidos.length === 0
          ? undefined
          : "Visão do dia por horário. Para atualizar status e bairros, abra a agenda."
      }
      acao={<Button label="Agenda de entregas" variant="secondary" size="sm" href="/entregas" />}
    >
      {pedidos.length === 0 ? (
        <EmptyState
          isCompact
          title="Nenhuma entrega ou retirada hoje"
          description="Nada combinado para esta data."
        />
      ) : celular || linha.comHorario.length === 0 ? (
        <ListaPorHorario comHorario={linha.comHorario} semHorario={linha.semHorario} />
      ) : (
        <TimelineDesktop
          comHorario={linha.comHorario}
          semHorario={linha.semHorario}
          marcas={linha.marcas}
          totalFaixas={linha.totalFaixas}
        />
      )}
    </SecaoDoPainel>
  )
}
