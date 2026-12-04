"use client"

import { useToast } from "@astryxdesign/core/Toast"
import { useState } from "react"

import { postar } from "@/lib/http/cliente"
import { podeTransicionar } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"

import { rotuloDoStatus, type PedidoLinha } from "./pedido-linha"

/** Arrasto, menu e atalho de avanço compartilham a mesma gravação de status. */
export function useMovimentoDoPedido(papel: PapelMembro, onAtualizar: () => void | Promise<void>) {
  const avisar = useToast()
  const [otimista, setOtimista] = useState<Record<string, StatusPedido>>({})
  const [cancelando, setCancelando] = useState<PedidoLinha | null>(null)
  const [motivo, setMotivo] = useState("")
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState("")

  function statusDe(pedido: PedidoLinha): StatusPedido {
    return otimista[pedido.id] ?? pedido.status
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
      setErro("")
      setCancelando(pedido)
      return
    }
    setOtimista((atualOtimista) => ({ ...atualOtimista, [pedido.id]: para }))
    try {
      await postar(`/api/v1/pedidos/${pedido.id}/status`, { para })
      await Promise.resolve(onAtualizar())
      avisar({
        body: `Pedido #${pedido.numero} movido para ${rotuloDoStatus(para).toLocaleLowerCase("pt-BR")}.`,
        uniqueID: `kanban-movido-${pedido.id}`,
      })
    } catch (causa) {
      avisar({
        body: causa instanceof Error ? causa.message : "Não foi possível mover o pedido.",
        type: "error",
        uniqueID: `kanban-erro-${pedido.id}`,
      })
      await Promise.resolve(onAtualizar()).catch(() => undefined)
    } finally {
      setOtimista(({ [pedido.id]: _descartado, ...resto }) => resto)
    }
  }

  async function confirmarCancelamento() {
    if (!cancelando) return
    setProcessando(true)
    setErro("")
    try {
      await postar(`/api/v1/pedidos/${cancelando.id}/cancelar`, { motivo })
      await Promise.resolve(onAtualizar())
      avisar({ body: `Pedido #${cancelando.numero} cancelado.`, uniqueID: `kanban-cancelado-${cancelando.id}` })
      setCancelando(null)
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível cancelar o pedido.")
    } finally {
      setProcessando(false)
    }
  }

  function fecharCancelamento() {
    if (!processando) setCancelando(null)
  }

  return { statusDe, mover, cancelando, motivo, setMotivo, processando, erro, confirmarCancelamento, fecharCancelamento }
}
