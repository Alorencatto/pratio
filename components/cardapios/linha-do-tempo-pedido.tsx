"use client"

import { HStack } from "@astryxdesign/core/HStack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { ROTULO_STATUS_PEDIDO, corDoStatus, type CorDeStatus } from "@/lib/domain/rotulos"
import type { StatusPedido } from "@/lib/generated/prisma/enums"

const ETAPAS: StatusPedido[] = ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "ENTREGUE"]

/**
 * Linha do tempo do pedido para acompanhamento público (Fase 2.7, RF-307).
 */
export function LinhaDoTempoPedido({ statusAtual }: { statusAtual: StatusPedido }) {
  const indiceAtual = ETAPAS.indexOf(statusAtual)

  return (
    <VStack gap={2}>
      {ETAPAS.map((etapa, i) => {
        const concluido = i < indiceAtual || statusAtual === etapa
        const ativo = statusAtual === etapa
        const variant: CorDeStatus = concluido ? "success" : "neutral"

        return (
          <HStack key={etapa} gap={2} vAlign="center">
            <StatusDot variant={ativo ? corDoStatus(etapa) : variant} label="" />
            <Text weight={ativo ? "semibold" : "normal"} color={concluido ? "primary" : "secondary"}>
              {ROTULO_STATUS_PEDIDO[etapa]}
            </Text>
          </HStack>
        )
      })}
    </VStack>
  )
}
