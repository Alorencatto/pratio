"use client"

import { AlertDialog } from "@astryxdesign/core/AlertDialog"
import { Banner } from "@astryxdesign/core/Banner"
import { useEffect, useState } from "react"

import { consultar, postar } from "@/lib/http/cliente"

const ROTULO: Record<string, string> = {
  BLOQUEADO: "Dia bloqueado",
  FECHADO: "Dia fechado",
  LOTADO: "Dia lotado",
  QUASE_CHEIO: "Quase cheio",
  LIVRE: "Livre",
}

export function useAvisosDaAgenda(dataEntrega: string, pedidoId?: string) {
  const [situacao, setSituacao] = useState("")
  const [avisos, setAvisos] = useState<string[]>([])
  const [confirmando, setConfirmando] = useState(false)

  useEffect(() => {
    let cancelado = false
    void consultar<{ situacao: string; motivoBloqueio: string | null; pedidos: number; unidades: number }>(
      `/api/v1/agenda/dia?data=${encodeURIComponent(dataEntrega)}`,
    )
      .then((dia) => {
        if (cancelado) return
        const motivo = dia.motivoBloqueio ? `: ${dia.motivoBloqueio}` : ""
        const rotuloPedidos = dia.pedidos === 1 ? "1 pedido" : `${dia.pedidos} pedidos`
        const rotuloUnidades = dia.unidades === 1 ? "1 unidade" : `${dia.unidades} unidades`
        setSituacao(`${ROTULO[dia.situacao] ?? dia.situacao}${motivo} · ${rotuloPedidos} · ${rotuloUnidades}`)
      })
      .catch(() => {
        if (!cancelado) setSituacao("")
      })
    return () => {
      cancelado = true
    }
  }, [dataEntrega])

  async function conferir(itens: { produtoId: string; quantidade: number }[]) {
    const conferencia = await postar<{ avisos: { mensagem: string }[] }>("/api/v1/agenda/conferir", {
      data: dataEntrega,
      pedidoId,
      itens,
    })
    if (!conferencia.avisos.length) return true
    setAvisos(conferencia.avisos.map((aviso) => aviso.mensagem))
    setConfirmando(true)
    return false
  }

  return { situacao, avisos, confirmando, setConfirmando, conferir }
}

export function BannerSituacaoDoDia({ texto }: { texto: string }) {
  if (!texto) return null
  return <Banner status="info" title="Situação do dia" description={texto} collapsible={false} />
}

export function DialogoAvisosDaAgenda({
  aberto,
  avisos,
  aoFechar,
  aoConfirmar,
}: {
  aberto: boolean
  avisos: string[]
  aoFechar: () => void
  aoConfirmar: () => void
}) {
  return (
    <AlertDialog
      isOpen={aberto}
      onOpenChange={(proximo) => {
        if (!proximo) aoFechar()
      }}
      title="Confirmar avisos da agenda"
      description={avisos.join(" ")}
      actionLabel="Salvar mesmo assim"
      cancelLabel="Voltar"
      actionVariant="primary"
      onAction={aoConfirmar}
    />
  )
}
