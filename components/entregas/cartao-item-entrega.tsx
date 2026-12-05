"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ItemEntregaAgenda } from "@/lib/domain/entregas"
import {
  corDoStatus,
  corDoStatusEntrega,
  formatarReais,
  ROTULO_STATUS_ENTREGA,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import { podeTransicionar } from "@/lib/domain/status-pedido"
import { formatarTelefoneBR } from "@/lib/domain/telefone"
import type { PapelMembro } from "@/lib/generated/prisma/enums"

export function CartaoItemEntrega({
  item, papel, ocupado, onStatus,
}: {
  item: ItemEntregaAgenda
  papel: PapelMembro
  ocupado: boolean
  onStatus: (item: ItemEntregaAgenda, status: "EM_ROTA" | "ENTREGUE") => void
}) {
  const podeSair = podeTransicionar(item.statusPedido, "SAIU_PARA_ENTREGA", "ENTREGA", papel).ok
  const podeEntregar = podeTransicionar(item.statusPedido, "ENTREGUE", "ENTREGA", papel).ok
  const telLimpo = item.cliente.telefone.replace(/\D/g, "")

  return (
    <Card>
      <VStack gap={2}>
        <HStack gap={2} wrap="wrap" vAlign="center" hAlign="between">
          <HStack gap={2} wrap="wrap" vAlign="center">
            <Link href={`/pedidos/${item.pedidoId}`}>Pedido #{item.numero}</Link>
            <Text>· {item.cliente.nome}</Text>
          </HStack>
          <HStack gap={3} wrap="wrap" vAlign="center">
            <HStack gap={1} vAlign="center">
              <StatusDot variant={corDoStatus(item.statusPedido)} label={ROTULO_STATUS_PEDIDO[item.statusPedido]} />
              <Text size="sm">{ROTULO_STATUS_PEDIDO[item.statusPedido]}</Text>
            </HStack>
            <HStack gap={1} vAlign="center">
              <StatusDot variant={corDoStatusEntrega(item.statusEntrega)} label={ROTULO_STATUS_ENTREGA[item.statusEntrega]} />
              <Text size="sm">{ROTULO_STATUS_ENTREGA[item.statusEntrega]}</Text>
            </HStack>
          </HStack>
        </HStack>

        <Text>{item.enderecoResumo || "Endereço não informado"}</Text>
        <Text type="supporting">
          Itens: {item.itensResumo} · Taxa:{" "}
          {item.taxaEntregaCentavos > 0 ? formatarReais(item.taxaEntregaCentavos) : "Grátis"} · Total:{" "}
          {formatarReais(item.totalCentavos)}
        </Text>
        {item.observacaoEntrega ? <Text type="supporting">Obs. entrega: {item.observacaoEntrega}</Text> : null}
        {item.observacaoPedido ? <Text type="supporting">Obs. pedido: {item.observacaoPedido}</Text> : null}

        <HStack gap={2} wrap="wrap" vAlign="center">
          <Link href={`tel:${item.cliente.telefone}`}>Ligar ({formatarTelefoneBR(item.cliente.telefone)})</Link>
          {telLimpo ? <Link href={`https://wa.me/${telLimpo}`} target="_blank">WhatsApp</Link> : null}
          {item.linkMapa ? <Link href={item.linkMapa} target="_blank">Abrir mapa</Link> : null}
          {podeSair ? (
            <Button label="Saiu para entrega" variant="secondary" size="sm" isLoading={ocupado} onClick={() => onStatus(item, "EM_ROTA")} />
          ) : null}
          {podeEntregar ? (
            <Button label="Marcar entregue" variant="primary" size="sm" isLoading={ocupado} onClick={() => onStatus(item, "ENTREGUE")} />
          ) : null}
        </HStack>
      </VStack>
    </Card>
  )
}
