"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState, type PointerEvent as EventoDePonteiro } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { destinosPossiveis, podeTransicionar } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"

import { CartaoDoPedido } from "./cartao-do-pedido"
import { DialogoMotivoCancelamento } from "./dialogo-motivo-cancelamento"
import { REAIS, STATUS_DO_PEDIDO, varianteDoStatus, type PedidoLinha } from "./pedido-linha"
import { useMovimentoDoPedido } from "./use-movimento-do-pedido"

/** Distância (px) que o ponteiro precisa percorrer para um clique virar arrasto. */
const LIMITE_DO_ARRASTO = 5
const ELEMENTOS_INTERATIVOS = "a, button, [role='menuitem'], [role='menu']"

interface Arrasto {
  id: string
  sobre: StatusPedido | null
}

interface QuadroKanbanProps {
  pedidos: PedidoLinha[]
  papel: PapelMembro
  hoje: ISODateString
  onAtualizar: () => void | Promise<void>
}

/** Quadro por status (RF-402). Arrastar ou o menu muda o status (RF-403). */
export function QuadroKanban({ pedidos, papel, hoje, onAtualizar }: QuadroKanbanProps) {
  const movimento = useMovimentoDoPedido(papel, onAtualizar)
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const colunas = useRef(new Map<StatusPedido, HTMLElement>())
  const encerrarArrasto = useRef<(() => void) | null>(null)

  useEffect(() => () => encerrarArrasto.current?.(), [])
  useEffect(() => {
    if (!arrasto) return
    const anterior = document.body.style.userSelect
    document.body.style.userSelect = "none"
    return () => { document.body.style.userSelect = anterior }
  }, [arrasto])

  const origem = arrasto ? pedidos.find((pedido) => pedido.id === arrasto.id) : undefined

  function colunaSob(x: number, y: number): StatusPedido | null {
    for (const [status, el] of colunas.current) {
      const retangulo = el.getBoundingClientRect()
      if (x >= retangulo.left && x <= retangulo.right && y >= retangulo.top && y <= retangulo.bottom) return status
    }
    return null
  }

  function registrarColuna(status: StatusPedido) {
    return (el: HTMLElement | null) => {
      if (el) colunas.current.set(status, el)
      else colunas.current.delete(status)
    }
  }

  function iniciarArrasto(evento: EventoDePonteiro<HTMLDivElement>, pedido: PedidoLinha) {
    if (evento.button !== 0 || evento.pointerType === "touch") return
    if ((evento.target as HTMLElement).closest(ELEMENTOS_INTERATIVOS)) return
    if (!destinosPossiveis(movimento.statusDe(pedido), pedido.tipoEntrega as TipoEntrega, papel).length) return
    encerrarArrasto.current?.()

    const { clientX: x0, clientY: y0 } = evento
    let ativo = false
    let sobre: StatusPedido | null = null

    const aoMover = (e: PointerEvent) => {
      if (!ativo && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < LIMITE_DO_ARRASTO) return
      const nova = colunaSob(e.clientX, e.clientY)
      if (!ativo || nova !== sobre) {
        if (!ativo) window.getSelection()?.removeAllRanges()
        ativo = true
        sobre = nova
        setArrasto({ id: pedido.id, sobre })
      }
    }
    const aoSoltar = () => {
      const destino = ativo ? sobre : null
      encerrar()
      if (destino) void movimento.mover(pedido, destino)
    }
    const encerrar = () => {
      window.removeEventListener("pointermove", aoMover)
      window.removeEventListener("pointerup", aoSoltar)
      window.removeEventListener("pointercancel", encerrar)
      encerrarArrasto.current = null
      setArrasto(null)
    }
    encerrarArrasto.current = encerrar
    window.addEventListener("pointermove", aoMover)
    window.addEventListener("pointerup", aoSoltar)
    window.addEventListener("pointercancel", encerrar)
  }

  function varianteDaColuna(status: StatusPedido): "muted" | "green" | "red" | "blue" | "default" {
    if (!arrasto || !origem) return "default"
    const permitido = podeTransicionar(movimento.statusDe(origem), status, origem.tipoEntrega as TipoEntrega, papel).ok
    if (arrasto.sobre === status) return permitido ? "green" : "red"
    return permitido ? "blue" : "muted"
  }

  return (
    <VStack gap={3}>
      <Text type="supporting">
        {arrasto && origem
          ? `Solte o pedido #${origem.numero} em uma coluna destacada para mudar o status.`
          : "Arraste um pedido para outra coluna, use o botão do próximo passo ou o menu do card."}
      </Text>
      <HStack gap={2} wrap="wrap" vAlign="stretch">
        {STATUS_DO_PEDIDO.map((coluna) => {
          const cards = pedidos.filter((pedido) => movimento.statusDe(pedido) === coluna.value)
          const totalCentavos = cards.reduce((soma, pedido) => soma + pedido.totalCentavos, 0)
          return (
            <StackItem key={coluna.value} crossAlignSelf="stretch">
              <Card ref={registrarColuna(coluna.value)} width="16rem" height="100%" variant={varianteDaColuna(coluna.value)} padding={3}>
                <VStack gap={3}>
                  <HStack gap={2} vAlign="center" hAlign="between">
                    <HStack gap={2} vAlign="center">
                      <StatusDot label={coluna.label} variant={varianteDoStatus(coluna.value)} />
                      <Heading level={3}>{coluna.label}</Heading>
                    </HStack>
                    <Badge label={cards.length} variant="neutral" />
                  </HStack>
                  <Text type="supporting">{cards.length === 0 ? "Sem pedidos" : `Total ${REAIS(totalCentavos)}`}</Text>
                  {cards.length ? cards.map((pedido) => (
                    <CartaoDoPedido
                      key={pedido.id}
                      pedido={pedido}
                      status={movimento.statusDe(pedido)}
                      papel={papel}
                      hoje={hoje}
                      emArrasto={arrasto?.id === pedido.id}
                      onPointerDown={(evento) => iniciarArrasto(evento, pedido)}
                      onMover={(para) => void movimento.mover(pedido, para)}
                    />
                  )) : <Text type="supporting">Nenhum pedido</Text>}
                </VStack>
              </Card>
            </StackItem>
          )
        })}
      </HStack>
      <DialogoMotivoCancelamento
        pedido={movimento.cancelando}
        motivo={movimento.motivo}
        erro={movimento.erro}
        processando={movimento.processando}
        onMotivo={movimento.setMotivo}
        onFechar={movimento.fecharCancelamento}
        onConfirmar={() => void movimento.confirmarCancelamento()}
      />
    </VStack>
  )
}
