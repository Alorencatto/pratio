"use client"

import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import type { PedidoLinha } from "./pedido-linha"

interface DialogoMotivoCancelamentoProps {
  pedido: PedidoLinha | null
  motivo: string
  erro: string
  processando: boolean
  onMotivo: (valor: string) => void
  onFechar: () => void
  onConfirmar: () => void
}

/** Motivo obrigatório antes de cancelar a partir do quadro (RF-408). */
export function DialogoMotivoCancelamento({
  pedido,
  motivo,
  erro,
  processando,
  onMotivo,
  onFechar,
  onConfirmar,
}: DialogoMotivoCancelamentoProps) {
  return (
    <Dialog isOpen={pedido !== null} onOpenChange={(aberto) => { if (!aberto) onFechar() }} purpose="form">
      <VStack gap={4}>
        <Heading level={2}>Cancelar pedido #{pedido?.numero}</Heading>
        <Text>Informe o motivo. O cancelamento libera a capacidade do dia e não pode ser desfeito.</Text>
        <TextInput
          label="Motivo do cancelamento"
          value={motivo}
          onChange={onMotivo}
          status={erro ? { type: "error", message: erro } : undefined}
        />
        <HStack gap={2} hAlign="end">
          <Button label="Voltar" variant="secondary" isDisabled={processando} onClick={onFechar} />
          <Button
            label="Cancelar pedido"
            variant="destructive"
            isLoading={processando}
            isDisabled={motivo.trim().length < 3}
            onClick={onConfirmar}
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}
