"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { MoreMenu } from "@astryxdesign/core/MoreMenu"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { PointerEvent as EventoDePonteiro } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel } from "@/lib/domain/rotulos"
import { destinosPossiveis, proximosStatus } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"

import {
  REAIS,
  ROTULO_DO_PAGAMENTO,
  resumoDosItens,
  rotuloDaMudanca,
  rotuloDoAvanco,
  varianteDoPagamento,
  type PedidoLinha,
} from "./pedido-linha"

interface CartaoDoPedidoProps {
  pedido: PedidoLinha
  status: StatusPedido
  papel: PapelMembro
  hoje: ISODateString
  emArrasto?: boolean
  onPointerDown?: (evento: EventoDePonteiro<HTMLDivElement>) => void
  onMover: (para: StatusPedido) => void
}

/** Card operacional: quem é, o que leva, e o próximo passo sem abrir o pedido. */
export function CartaoDoPedido({ pedido, status, papel, hoje, emArrasto = false, onPointerDown, onMover }: CartaoDoPedidoProps) {
  const tipo = pedido.tipoEntrega as TipoEntrega
  const destinos = destinosPossiveis(status, tipo, papel)
  const seguinte = proximosStatus(status, tipo, papel).find((destino) => destino !== "CANCELADO")
  const avanco = seguinte ? rotuloDoAvanco(seguinte) : null
  const pagamento = ROTULO_DO_PAGAMENTO[pedido.statusPagamento] ?? pedido.statusPagamento
  const pendentes = Array.isArray(pedido.itensExternosPendentes) ? pedido.itensExternosPendentes.length : 0
  const ifood = pedido.canal === "IFOOD"

  return (
    <Card elevation={emArrasto ? "med" : "low"} variant={emArrasto ? "blue" : "default"} padding={3} onPointerDown={onPointerDown}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="start" hAlign="between">
          <VStack gap={0}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Link href={`/pedidos/${pedido.id}`} weight="semibold">{`#${pedido.numero}`}</Link>
              {ifood ? <Badge label="iFood" variant="orange" /> : null}
              {pedido.criadoViaMcp ? <Badge label="Manual · via MCP" variant="neutral" /> : null}
              {pendentes > 0 ? <Badge label="Custo incompleto" variant="warning" /> : null}
            </HStack>
            <Text maxLines={1} weight="medium">{pedido.cliente.nome}</Text>
          </VStack>
          {destinos.length ? (
            <MoreMenu
              label={`Ações do pedido #${pedido.numero}`}
              size="sm"
              alignment="end"
              items={destinos.map((para) => ({
                label: rotuloDaMudanca(status, para),
                variant: para === "CANCELADO" ? ("destructive" as const) : undefined,
                onClick: () => onMover(para),
              }))}
            />
          ) : null}
        </HStack>
        <Text type="supporting" size="sm">
          {dataAmigavel(pedido.dataEntrega as ISODateString, hoje)} · {tipo === "ENTREGA" ? "Entrega" : "Retirada"}
        </Text>
        <Text type="supporting" size="sm" maxLines={2}>{resumoDosItens(pedido.itens)}</Text>
        <HStack gap={2} vAlign="center" hAlign="between">
          <StatusDot label={pagamento} variant={varianteDoPagamento(pedido.statusPagamento)} />
          <Text weight="semibold" hasTabularNumbers>{REAIS(pedido.totalCentavos)}</Text>
        </HStack>
        {seguinte && avanco ? (
          <Button label={avanco} variant="primary" size="sm" onClick={() => onMover(seguinte)} />
        ) : null}
      </VStack>
    </Card>
  )
}
