"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"

import { segundosRestantesParaConfirmarIfood } from "@/lib/domain/status-ifood"
import { consultar, postar } from "@/lib/http/cliente"
import type { StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"

export function AcoesIfood({
  pedidoId,
  status,
  tipoEntrega,
  criadoEm,
}: {
  pedidoId: string
  status: StatusPedido
  tipoEntrega: TipoEntrega
  criadoEm: string | Date
}) {
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [restante, setRestante] = useState(() => segundosRestantesParaConfirmarIfood(new Date(criadoEm)))

  useEffect(() => {
    if (status !== "PENDENTE") return
    const id = window.setInterval(() => {
      setRestante(segundosRestantesParaConfirmarIfood(new Date(criadoEm)))
    }, 1000)
    return () => window.clearInterval(id)
  }, [criadoEm, status])

  async function executar(caminho: string, corpo?: unknown) {
    setOcupado(true)
    setErro("")
    setMensagem("")
    try {
      await postar(`/api/v1/pedidos/${pedidoId}/ifood/${caminho}`, corpo ?? {})
      setMensagem("Solicitação enviada ao iFood. O status muda quando o evento chegar.")
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao chamar o iFood.")
    } finally {
      setOcupado(false)
    }
  }

  async function cancelar() {
    setOcupado(true)
    setErro("")
    try {
      const { itens } = await consultar<{ itens: { cancelCodeId: string; description: string }[] }>(
        `/api/v1/pedidos/${pedidoId}/ifood/motivos-cancelamento`,
      )
      const motivo = itens[0]
      if (!motivo) throw new Error("Nenhum motivo de cancelamento disponível.")
      await postar(`/api/v1/pedidos/${pedidoId}/ifood/cancelar`, {
        cancellationCode: motivo.cancelCodeId,
        reason: motivo.description,
      })
      setMensagem("Cancelamento solicitado. Aguarde o evento do iFood.")
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao cancelar no iFood.")
    } finally {
      setOcupado(false)
    }
  }

  const minutos = Math.floor(restante / 60)
  const segundos = restante % 60
  const alertaPrazo = status === "PENDENTE" && restante <= 120

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Ações iFood</Heading>
        <Text type="supporting">
          O status no Pratio só avança quando o iFood confirma o evento (não no envio da ação).
        </Text>
        {status === "PENDENTE" ? (
          <Banner
            status={alertaPrazo ? "warning" : "info"}
            title={
              restante > 0
                ? `Confirmar em até ${minutos}:${String(segundos).padStart(2, "0")}`
                : "Prazo de confirmação esgotado — o iFood pode cancelar automaticamente"
            }
            collapsible={false}
          />
        ) : null}
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}
        <HStack gap={2} wrap="wrap">
          {status === "PENDENTE" ? (
            <Button label="Confirmar no iFood" variant="primary" isDisabled={ocupado} onClick={() => void executar("confirmar")} />
          ) : null}
          {status === "CONFIRMADO" ? (
            <Button label="Iniciar preparo" variant="primary" isDisabled={ocupado} onClick={() => void executar("iniciar-preparo")} />
          ) : null}
          {status === "EM_PRODUCAO" ? (
            <Button label="Pronto no iFood" variant="primary" isDisabled={ocupado} onClick={() => void executar("pronto")} />
          ) : null}
          {status === "PRONTO" && tipoEntrega === "ENTREGA" ? (
            <Button label="Despachar" variant="primary" isDisabled={ocupado} onClick={() => void executar("despachar")} />
          ) : null}
          {status !== "CANCELADO" && status !== "ENTREGUE" ? (
            <Button label="Cancelar no iFood" variant="destructive" isDisabled={ocupado} onClick={() => void cancelar()} />
          ) : null}
        </HStack>
      </VStack>
    </Card>
  )
}
