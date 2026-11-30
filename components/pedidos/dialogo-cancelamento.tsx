"use client"

import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { postar } from "@/lib/http/cliente"

interface DialogoCancelamentoProps {
  pedidoId: string
  numero: number
  onCancelado: () => void
}

/** Diálogo destrutivo de confirmação com motivo obrigatório (RF-408). */
export function DialogoCancelamento({ pedidoId, numero, onCancelado }: DialogoCancelamentoProps) {
  const [aberto, setAberto] = useState(false)
  const [motivo, setMotivo] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  function abrir() {
    setMotivo("")
    setErro("")
    setAberto(true)
  }

  async function cancelar() {
    setErro("")
    setEnviando(true)
    try {
      await postar(`/api/v1/pedidos/${pedidoId}/cancelar`, { motivo })
      setAberto(false)
      onCancelado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível cancelar o pedido.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Button label="Cancelar pedido" variant="destructive" size="lg" onClick={abrir} />
      <Dialog
        isOpen={aberto}
        onOpenChange={(proximo) => {
          if (!proximo && !enviando) setAberto(false)
        }}
        purpose="form"
      >
        <VStack gap={4}>
          <Heading level={2}>Cancelar o pedido #{numero}?</Heading>
          <Text>O cliente deixa de ver o pedido como ativo. Esta ação não pode ser desfeita.</Text>
          <TextInput
            label="Motivo do cancelamento"
            value={motivo}
            onChange={setMotivo}
            size="lg"
            status={erro ? { type: "error", message: erro } : undefined}
          />
          <HStack gap={3} hAlign="end">
            <Button
              label="Voltar"
              variant="secondary"
              size="lg"
              isDisabled={enviando}
              onClick={() => setAberto(false)}
            />
            <Button
              label="Sim, cancelar"
              variant="destructive"
              size="lg"
              isLoading={enviando}
              isDisabled={motivo.trim().length < 3}
              onClick={cancelar}
            />
          </HStack>
        </VStack>
      </Dialog>
    </>
  )
}
