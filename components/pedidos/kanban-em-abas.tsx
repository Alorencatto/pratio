"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Dialog } from "@astryxdesign/core/Dialog"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { MoreMenu } from "@astryxdesign/core/MoreMenu"
import { StackItem } from "@astryxdesign/core/Stack"
import { Tab, TabList } from "@astryxdesign/core/TabList"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel, ROTULO_STATUS_PAGAMENTO, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import { destinosPossiveis } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"
import { postar } from "@/lib/http/cliente"

import { REAIS, rotuloDaMudanca, rotuloDoStatus, type PedidoLinha } from "./pedido-linha"

const COLUNAS: StatusPedido[] = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
]

interface KanbanEmAbasProps {
  pedidos: PedidoLinha[]
  papel: PapelMembro
  hoje: ISODateString
  onAtualizar: () => Promise<void>
}

/** Kanban mobile em abas por status com contagem e mudança rápida pelo menu (RF-402, RF-403). */
export function KanbanEmAbas({ pedidos, papel, hoje, onAtualizar }: KanbanEmAbasProps) {
  const avisar = useToast()
  const [aba, setAba] = useState<string>(
    COLUNAS.find((s) => pedidos.some((p) => p.status === s)) ?? "PENDENTE",
  )
  const [cancelando, setCancelando] = useState<PedidoLinha | null>(null)
  const [motivo, setMotivo] = useState("")
  const [processando, setProcessando] = useState(false)
  const [erroCancelamento, setErroCancelamento] = useState("")

  const daAba = pedidos.filter((p) => p.status === aba)

  async function mover(pedido: PedidoLinha, para: StatusPedido) {
    if (para === "CANCELADO") {
      setMotivo("")
      setErroCancelamento("")
      setCancelando(pedido)
      return
    }

    const statusAnterior = pedido.status
    let cancelado = false
    let timeoutId: NodeJS.Timeout

    // Atualiza otimisticamente
    await onAtualizar()

    // Toast com desfazer (5 segundos)
    avisar({
      body: `Pedido #${pedido.numero} movido para ${rotuloDoStatus(para).toLocaleLowerCase("pt-BR")}.`,
      uniqueID: `kanban-mobile-movido-${pedido.id}`,
      actions: [
        {
          label: "Desfazer",
          onClick: async () => {
            cancelado = true
            clearTimeout(timeoutId)
            try {
              await postar(`/api/v1/pedidos/${pedido.id}/status`, { para: statusAnterior })
              await onAtualizar()
            } catch (e) {
              avisar({
                body: "Não foi possível desfazer",
                type: "error",
                uniqueID: `kanban-erro-desfazer-${pedido.id}`,
              })
            }
          },
        },
      ],
    })

    // Aguarda 5s antes de confirmar
    await new Promise((resolve) => {
      timeoutId = setTimeout(resolve, 5000)
    })

    if (!cancelado) {
      try {
        await postar(`/api/v1/pedidos/${pedido.id}/status`, { para })
      } catch (e) {
        avisar({
          body: e instanceof Error ? e.message : "Não foi possível mover o pedido.",
          type: "error",
          uniqueID: `kanban-mobile-erro-${pedido.id}`,
        })
        // Reverte otimista
        await onAtualizar()
      }
    }
  }

  async function confirmarCancelamento() {
    if (!cancelando) return
    setProcessando(true)
    setErroCancelamento("")
    try {
      await postar(`/api/v1/pedidos/${cancelando.id}/cancelar`, { motivo })
      await onAtualizar()
      avisar({ body: `Pedido #${cancelando.numero} cancelado.`, uniqueID: `kanban-mobile-cancelado-${cancelando.id}` })
      setCancelando(null)
    } catch (e) {
      setErroCancelamento(e instanceof Error ? e.message : "Não foi possível cancelar o pedido.")
    } finally {
      setProcessando(false)
    }
  }

  return (
    <VStack gap={3}>
      <TabList role="tablist" value={aba} onChange={setAba} overflow="scroll">
        {COLUNAS.map((status) => (
          <Tab
            key={status}
            value={status}
            label={ROTULO_STATUS_PEDIDO[status]}
            endContent={<Text type="supporting">{pedidos.filter((p) => p.status === status).length}</Text>}
          />
        ))}
      </TabList>
      {daAba.length === 0 ? (
        <EmptyState
          title={`Nenhum pedido ${ROTULO_STATUS_PEDIDO[aba as StatusPedido].toLocaleLowerCase("pt-BR")}`}
          description="Os pedidos aparecem aqui quando mudam de etapa."
        />
      ) : (
        <VStack gap={3}>
          {daAba.map((pedido) => {
            const destinos = destinosPossiveis(pedido.status, pedido.tipoEntrega as TipoEntrega, papel)
            return (
              <Card key={pedido.id} padding={3}>
                <VStack gap={2}>
                  <HStack gap={2} vAlign="center">
                    <StackItem size="fill">
                      <Button
                        label={`#${pedido.numero} · ${pedido.cliente.nome}`}
                        variant="ghost"
                        size="lg"
                        href={`/pedidos/${pedido.id}`}
                      />
                    </StackItem>
                    {destinos.length ? (
                      <MoreMenu
                        label={`Ações do pedido #${pedido.numero}`}
                        alignment="end"
                        items={destinos.map((para) => ({
                          label: rotuloDaMudanca(pedido.status, para),
                          variant: para === "CANCELADO" ? ("destructive" as const) : undefined,
                          onClick: () => void mover(pedido, para),
                        }))}
                      />
                    ) : null}
                  </HStack>
                  <HStack gap={2} hAlign="between" vAlign="center">
                    <Text color="secondary">
                      {dataAmigavel(pedido.dataEntrega as ISODateString, hoje)} ·{" "}
                      {ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento] ?? pedido.statusPagamento}
                    </Text>
                    <Text weight="semibold">{REAIS(pedido.totalCentavos)}</Text>
                  </HStack>
                </VStack>
              </Card>
            )
          })}
        </VStack>
      )}
      <Dialog
        isOpen={cancelando !== null}
        onOpenChange={(aberto) => {
          if (!aberto && !processando) setCancelando(null)
        }}
        purpose="form"
      >
        <VStack gap={4}>
          <Heading level={2}>Cancelar pedido #{cancelando?.numero}</Heading>
          <Text>Informe o motivo. O cancelamento libera a capacidade do dia e não pode ser desfeito.</Text>
          <TextInput
            label="Motivo do cancelamento"
            value={motivo}
            onChange={setMotivo}
            size="lg"
            status={erroCancelamento ? { type: "error", message: erroCancelamento } : undefined}
          />
          <HStack gap={2} hAlign="end">
            <Button
              label="Voltar"
              variant="secondary"
              size="lg"
              isDisabled={processando}
              onClick={() => setCancelando(null)}
            />
            <Button
              label="Sim, cancelar"
              variant="destructive"
              size="lg"
              isLoading={processando}
              isDisabled={motivo.trim().length < 3}
              onClick={confirmarCancelamento}
            />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  )
}
