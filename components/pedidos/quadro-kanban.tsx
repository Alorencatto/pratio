"use client"

import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { MoreMenu } from "@astryxdesign/core/MoreMenu"
import { StackItem } from "@astryxdesign/core/Stack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState, type PointerEvent as EventoDePonteiro } from "react"
import { postar } from "@/lib/http/cliente"
import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel } from "@/lib/domain/rotulos"
import { destinosPossiveis, podeTransicionar } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"
import { REAIS, ROTULO_DO_PAGAMENTO, rotuloDaMudanca, rotuloDoStatus, STATUS_DO_PEDIDO, varianteDoStatus, type PedidoLinha } from "./pedido-linha"

/** Distância (px) que o ponteiro precisa percorrer para um clique virar arrasto. */
import { Card, CardContent } from "./ui/card"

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
  /** Recarrega a listagem; o quadro espera o retorno antes de largar o status otimista. */
  onAtualizar: () => Promise<void>
}

/** Quadro de pedidos por status (RF-402). Arrastar um card (mouse ou caneta) ou usar o menu "Mover para"/"Voltar para" muda o status (RF-403). */
export function QuadroKanban({ pedidos, papel, hoje, onAtualizar }: QuadroKanbanProps) {
  const avisar = useToast()
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const [otimista, setOtimista] = useState<Record<string, StatusPedido>>({})
  const [cancelando, setCancelando] = useState<PedidoLinha | null>(null)
  const [motivo, setMotivo] = useState("")
  const [processandoCancelamento, setProcessandoCancelamento] = useState(false)
  const [erroDoCancelamento, setErroDoCancelamento] = useState("")
  const colunas = useRef(new Map<StatusPedido, HTMLElement>())
  const encerrarArrasto = useRef<(() => void) | null>(null)

  useEffect(() => () => encerrarArrasto.current?.(), [])
  useEffect(() => {
    if (!arrasto) return
    const anterior = document.body.style.userSelect
    document.body.style.userSelect = "none"
    return () => { document.body.style.userSelect = anterior }
  }, [arrasto])

  const statusDe = (p: PedidoLinha): StatusPedido => otimista[p.id] ?? p.status
  const origem = arrasto ? pedidos.find((p) => p.id === arrasto.id) : undefined

  function colunaSob(x: number, y: number): StatusPedido | null {
    for (const [status, el] of colunas.current) {
      const r = el.getBoundingClientRect()
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return status
    }
    return null
  }

  function registrarColuna(status: StatusPedido) {
    return (el: HTMLElement | null) => {
      if (el) colunas.current.set(status, el)
      else colunas.current.delete(status)
    }
  }

  async function mover(pedido: PedidoLinha, para: StatusPedido) {
    const atual = statusDe(pedido)
    if (para === atual) return
    const permitido = podeTransicionar(atual, para, pedido.tipoEntrega as TipoEntrega, papel)
    if (!permitido.ok) {
      avisar({ body: permitido.motivo, type: "error", uniqueID: `kanban-recusado-${pedido.id}` })
      return
    }
    if (para === "CANCELADO") {
      setMotivo("")
      setErroDoCancelamento("")
      setCancelando(pedido)
      return
    }
    setOtimista((o) => ({ ...o, [pedido.id]: para }))
    try {
      await postar(`/api/v1/pedidos/${pedido.id}/status`, { para })
      await onAtualizar()
      avisar({ body: `Pedido #${pedido.numero} movido para ${rotuloDoStatus(para).toLocaleLowerCase("pt-BR")}.`, uniqueID: `kanban-movido-${pedido.id}` })
    } catch (e) {
      avisar({ body: e instanceof Error ? e.message : "Não foi possível mover o pedido.", type: "error", uniqueID: `kanban-erro-${pedido.id}` })
      await onAtualizar().catch(() => undefined)
    } finally {
      setOtimista(({ [pedido.id]: _descartado, ...resto }) => resto)
    }
  }

  async function confirmarCancelamento() {
    if (!cancelando) return
    setProcessandoCancelamento(true)
    setErroDoCancelamento("")
    try {
      await postar(`/api/v1/pedidos/${cancelando.id}/cancelar`, { motivo })
      await onAtualizar()
      avisar({ body: `Pedido #${cancelando.numero} cancelado.`, uniqueID: `kanban-cancelado-${cancelando.id}` })
      setCancelando(null)
    } catch (e) {
      setErroDoCancelamento(e instanceof Error ? e.message : "Não foi possível cancelar o pedido.")
    } finally {
      setProcessandoCancelamento(false)
    }
  }

  function iniciarArrasto(evento: EventoDePonteiro, pedido: PedidoLinha) {
    // Toque rola o quadro; nele a mudança de status é feita pelo menu do card.
    if (evento.button !== 0 || evento.pointerType === "touch") return
    if ((evento.target as HTMLElement).closest(ELEMENTOS_INTERATIVOS)) return
    if (!destinosPossiveis(statusDe(pedido), pedido.tipoEntrega as TipoEntrega, papel).length) return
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
      if (destino) void mover(pedido, destino)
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

  function variantDaColuna(status: StatusPedido) {
    if (!arrasto || !origem) return ""
    const permitido = podeTransicionar(statusDe(origem), status, origem.tipoEntrega as TipoEntrega, papel).ok
    if (arrasto.sobre === status) return permitido ? "ring-2 ring-green-600" : "ring-2 ring-red-600"
    return permitido ? "ring-1 ring-blue-500" : ""
  }

  return (
    <VStack gap={3}>
      {arrasto && origem ? (
        <Text type="supporting">Solte o pedido #{origem.numero} em uma coluna destacada para mudar o status.</Text>
      ) : (
        <Text type="supporting">Arraste um pedido para outra coluna ou use o menu do card para mudar o status.</Text>
      )}
      <HStack gap={3} isScrollable paddingBlockEnd={2}>
        {STATUS_DO_PEDIDO.map((coluna) => {
          const cards = pedidos.filter((p) => statusDe(p) === coluna.value)
          return (
            <StackItem key={coluna.value} crossAlignSelf="stretch">
              <Card ref={registrarColuna(coluna.value)} className={`h-full w-70 ${variantDaColuna(coluna.value)}`}>
                <CardContent>
                  <VStack gap={3}>
                    <HStack gap={2} vAlign="center" hAlign="between">
                      <HStack gap={2} vAlign="center">
                        <StatusDot label={coluna.label} variant={varianteDoStatus(coluna.value)} />
                        <Heading level={3}>{coluna.label}</Heading>
                      </HStack>
                      <Text type="supporting" hasTabularNumbers>{cards.length}</Text>
                    </HStack>
                    {cards.length ? cards.map((p) => (
                      <CardDoPedido
                        key={p.id}
                        pedido={p}
                        status={statusDe(p)}
                        papel={papel}
                        hoje={hoje}
                        emArrasto={arrasto?.id === p.id}
                        onPointerDown={(e) => iniciarArrasto(e, p)}
                        onMover={(para) => void mover(p, para)}
                      />
                    )) : <Text type="supporting">Nenhum pedido</Text>}
                  </VStack>
                </CardContent>
              </Card>
            </StackItem>
          )
        })}
      </HStack>
      <Dialog isOpen={cancelando !== null} onOpenChange={(aberto) => { if (!aberto && !processandoCancelamento) setCancelando(null) }} purpose="form">
        <VStack gap={4}>
          <Heading level={2}>Cancelar pedido #{cancelando?.numero}</Heading>
          <Text>Informe o motivo. O cancelamento libera a capacidade do dia e não pode ser desfeito.</Text>
          <TextInput label="Motivo do cancelamento" value={motivo} onChange={setMotivo} />
          {erroDoCancelamento ? <Text color="secondary">{erroDoCancelamento}</Text> : null}
          <HStack gap={2} hAlign="end">
            <Button label="Voltar" variant="secondary" isDisabled={processandoCancelamento} onClick={() => setCancelando(null)} />
            <Button label="Cancelar pedido" variant="destructive" isLoading={processandoCancelamento} isDisabled={motivo.trim().length < 3} onClick={confirmarCancelamento} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  )
}

interface CardDoPedidoProps {
  pedido: PedidoLinha
  status: StatusPedido
  papel: PapelMembro
  hoje: ISODateString
  emArrasto: boolean
  onPointerDown: (e: EventoDePonteiro) => void
  onMover: (para: StatusPedido) => void
}

function CardDoPedido({ pedido, status, papel, hoje, emArrasto, onPointerDown, onMover }: CardDoPedidoProps) {
  const destinos = destinosPossiveis(status, pedido.tipoEntrega as TipoEntrega, papel)
  return (
    <Card className={emArrasto ? "ring-2 ring-blue-500" : undefined} onPointerDown={onPointerDown}>
      <CardContent>
        <VStack gap={1}>
          <HStack gap={1} vAlign="center" hAlign="between">
            <Button label={`#${pedido.numero}`} variant="ghost" size="sm" href={`/pedidos/${pedido.id}`} />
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
          <Text maxLines={1}>{pedido.cliente.nome}</Text>
          <Text type="supporting">{dataAmigavel(pedido.dataEntrega as ISODateString, hoje)} · {REAIS(pedido.totalCentavos)}</Text>
          <Text type="supporting">{pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"} · {ROTULO_DO_PAGAMENTO[pedido.statusPagamento] ?? pedido.statusPagamento}</Text>
        </VStack>
      </CardContent>
    </Card>
  )
}
