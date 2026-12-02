import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PixDoPedido } from "@/components/pedidos/pix-do-pedido"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import {
  corDoStatus,
  dataAmigavel,
  formatarReais,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import { obterPedidoAcompanhado } from "@/lib/services/vitrine-publica"

export default async function PaginaPedido({ params }: { params: Promise<{ slug: string; token: string }> }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params
  const pedido = await obterPedidoAcompanhado(token, slug)
  if (!pedido) notFound()
  const hoje = hojeNoFuso(pedido.timezone)
  const rotuloPagamento = ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento]
  return (
    <main>
      <VStack gap={4}>
        <Heading level={1}>Acompanhe seu pedido</Heading>
        <Card>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Heading level={2}>Pedido #{pedido.numero}</Heading>
              <StatusDot variant={corDoStatus(pedido.status)} label={ROTULO_STATUS_PEDIDO[pedido.status]} />
            </HStack>
            <Text>
              Pagamento: {rotuloPagamento}
              {pedido.statusPagamento === "PENDENTE" ? " · Pix manual pendente de confirmação" : ""}
            </Text>
            {pedido.pix ? (
              <PixDoPedido 
                brCode={pedido.pix.copiaECola} 
                valor={formatarReais(pedido.pix.valorCentavos)}
                recebedor={cardapio.negocio?.nome ?? "Pratio"}
                qrCodeDataUrl={pedido.pix.qrCodeDataUrl}
              />
            ) : pedido.cobranca.valorCentavos > 0 && pedido.status !== "CANCELADO" && pedido.chavePix ? (
              <Text>Chave Pix: {pedido.chavePix} · Valor da etapa: {formatarReais(pedido.cobranca.valorCentavos)}. O pagamento será confirmado pelo negócio.</Text>
            ) : null}
            <Text>Entrega/retirada: {dataAmigavel(pedido.dataEntrega, hoje)}</Text>
            {pedido.sinalCentavos > 0 ? <Text>Sinal ({pedido.sinalPercentual}%): {formatarReais(pedido.sinalCentavos)} · Sinal pendente: {formatarReais(pedido.cobranca.sinalPendente)} · Saldo total: {formatarReais(pedido.cobranca.saldoCentavos)}</Text> : null}
            <Text weight="semibold">Total: {formatarReais(pedido.totalCentavos)}</Text>
            {pedido.itens.map((item, i) => (
              <Text key={i}>
                {item.quantidade} × {item.nomeSnapshot} — {formatarReais(item.totalCentavos)}
              </Text>
            ))}
            <Heading level={3}>Atualizações</Heading>
            {pedido.eventos.map((evento, i) => (
              <Text key={i}>
                {evento.statusNovo ? ROTULO_STATUS_PEDIDO[evento.statusNovo] : "Atualização"} ·{" "}
                {new Date(evento.createdAt).toLocaleString("pt-BR")}
              </Text>
            ))}
          </VStack>
        </Card>
      </VStack>
    </main>
  )
}
