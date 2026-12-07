"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState, type ReactNode } from "react"

import { AcoesDeEtiquetaDePedido } from "./acoes-de-etiqueta-de-pedido"

import { formatarReais, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { consultar, postar } from "@/lib/http/cliente"

import { AcoesDeStatus } from "./acoes-de-status"
import { DialogoCancelamento } from "./dialogo-cancelamento"
import { PainelDesconto } from "./painel-desconto"
import { PainelPagamento, type PagamentoItem } from "./painel-pagamento"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export interface PedidoAcao {
  id: string
  numero: number
  status: StatusPedido
  statusPagamento: string
  tipoEntrega: string
  totalCentavos: number
  subtotalCentavos: number
  taxaEntregaCentavos: number
  descontoCentavos: number
  custoTotalCentavos: number | null
  margemCentavos: number | null
  pagamentos: PagamentoItem[]
}

const EVENTO_POR_STATUS: Partial<Record<StatusPedido, string>> = {
  PENDENTE: "PEDIDO_RECEBIDO",
  CONFIRMADO: "PEDIDO_CONFIRMADO",
  EM_PRODUCAO: "EM_PRODUCAO",
  PRONTO: "PRONTO",
  SAIU_PARA_ENTREGA: "SAIU_PARA_ENTREGA",
  ENTREGUE: "ENTREGUE",
  CANCELADO: "CANCELADO",
}

/** Orquestra as ações do detalhe do pedido mantendo a próxima etapa fixa no rodapé (RF-402–412). */
export function AcoesDoPedido({
  pedido,
  proximos,
  anteriores,
  podeEditar,
  podeEstornar,
  depoisDasAcoes,
  podeImprimirEtiqueta,
}: {
  pedido: PedidoAcao
  proximos: StatusPedido[]
  anteriores: StatusPedido[]
  podeEditar: boolean
  podeEstornar: boolean
  depoisDasAcoes?: ReactNode
  podeImprimirEtiqueta: boolean
}) {
  const router = useRouter()
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(false)
  const [dataNova, setDataNova] = useState("")

  async function executar(fn: () => Promise<unknown>) {
    setErro("")
    setCarregando(true)
    try {
      await fn()
      router.refresh()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível atualizar o pedido.")
    } finally {
      setCarregando(false)
    }
  }

  async function avisar() {
    const evento = EVENTO_POR_STATUS[pedido.status]
    if (!evento) return
    const janela = window.open("about:blank", "_blank")
    if (janela) janela.opener = null
    await executar(async () => {
      const m = await consultar<{ href: string }>(`/api/v1/pedidos/${pedido.id}/mensagem?evento=${evento}`)
      await postar(`/api/v1/pedidos/${pedido.id}/notificacoes`, { evento })
      if (janela) janela.location.href = m.href
    })
  }

  const saldo = Math.max(
    0,
    pedido.totalCentavos -
      pedido.pagamentos
        .filter((p) => p.status === "CONFIRMADO")
        .reduce((soma, p) => soma + p.valorCentavos, 0),
  )

  const ativo = !["ENTREGUE", "CANCELADO"].includes(pedido.status)

  return (
    <>
      <Card>
        <VStack gap={4}>
          <Heading level={2}>Ações</Heading>
          {erro ? <Banner status="error" title="Ação não concluída" description={erro} collapsible={false} /> : null}
          <HStack gap={2} wrap="wrap">
            {podeEditar && ["PENDENTE", "CONFIRMADO"].includes(pedido.status) ? (
              <Button label="Editar pedido" variant="primary" size="lg" href={`/pedidos/${pedido.id}/editar`} />
            ) : null}
            {podeImprimirEtiqueta ? <AcoesDeEtiquetaDePedido pedidoId={pedido.id} /> : null}
            {pedido.status !== "CANCELADO" ? (
              <Button label="Avisar no WhatsApp" variant="secondary" size="lg" isLoading={carregando} onClick={avisar} />
            ) : null}
            <Button
              label="Abrir recibo PDF"
              variant="secondary"
              size="lg"
              href={`/api/v1/pedidos/${pedido.id}/recibo`}
              target="_blank"
            />
          </HStack>
          {anteriores.map((status) => (
            <Button
              key={status}
              label={`Voltar para ${ROTULO_STATUS_PEDIDO[status].toLocaleLowerCase("pt-BR")}`}
              variant="ghost"
              size="lg"
              isLoading={carregando}
              onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/status`, { para: status }))}
            />
          ))}
          <PainelPagamento
            pedidoId={pedido.id}
            saldoCentavos={saldo}
            podeRegistrar={podeEditar && pedido.statusPagamento !== "PAGO" && pedido.status !== "CANCELADO"}
            podeEstornar={podeEstornar}
            pagamentos={pedido.pagamentos}
            carregando={carregando}
            executar={executar}
          />
          {podeEditar && ativo ? (
            <PainelDesconto pedidoId={pedido.id} carregando={carregando} executar={executar} />
          ) : null}
          {podeEditar ? (
            <Collapsible defaultIsOpen={false} trigger={<Heading level={3}>Duplicar pedido</Heading>}>
              <VStack gap={3}>
                <DateInput
                  label="Nova data de entrega"
                  value={dataNova ? (dataNova as DataAstryx) : undefined}
                  onChange={(v) => setDataNova(v ?? "")}
                  presentation="adaptive-bottom-sheet"
                />
                <Button
                  label="Duplicar pedido"
                  variant="secondary"
                  size="lg"
                  isLoading={carregando}
                  isDisabled={!dataNova}
                  onClick={() =>
                    executar(async () => {
                      const novo = await postar<{ id: string }>(`/api/v1/pedidos/${pedido.id}/duplicar`, {
                        dataEntrega: dataNova,
                      })
                      router.push(`/pedidos/${novo.id}`)
                    })
                  }
                />
              </VStack>
            </Collapsible>
          ) : null}
          {podeEditar && ativo ? (
            <DialogoCancelamento
              pedidoId={pedido.id}
              numero={pedido.numero}
              onCancelado={() => router.refresh()}
            />
          ) : null}
          {pedido.custoTotalCentavos !== null ? (
            <VStack gap={1}>
              <Heading level={3}>Resultado estimado</Heading>
              <Text>Custo do pedido: {formatarReais(pedido.custoTotalCentavos)}</Text>
              <Text>Margem: {formatarReais(pedido.margemCentavos ?? 0)}</Text>
            </VStack>
          ) : null}
        </VStack>
      </Card>
      {depoisDasAcoes}
      <AcoesDeStatus
        pedidoId={pedido.id}
        statusAtual={ROTULO_STATUS_PEDIDO[pedido.status]}
        totalFormatado={formatarReais(pedido.totalCentavos)}
        proximos={proximos}
        carregando={carregando}
        executar={executar}
      />
    </>
  )
}
