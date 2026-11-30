import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Card } from "@astryxdesign/core/Card"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { obterPedidoAcompanhado } from "@/lib/services/vitrine-publica"
import { Carregando } from "@/components/shell/carregando"

export default async function PaginaPedido({ params }: { params: Promise<{ slug: string; token: string }> }) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params
  const pedido = await obterPedidoAcompanhado(token, slug)
  if (!pedido) notFound()
  return <main><VStack gap={4}><Heading level={1}>Acompanhe seu pedido</Heading><Card><VStack gap={2}><Heading level={2}>Pedido #{pedido.numero}</Heading><Text>Status: {pedido.status}</Text><Text>Pagamento: {pedido.statusPagamento === "PENDENTE" ? "Pix manual pendente de confirmação" : pedido.statusPagamento}</Text>{pedido.statusPagamento === "PENDENTE" && pedido.chavePix ? <Text>Chave Pix: {pedido.chavePix}. O pagamento será confirmado pelo negócio.</Text> : null}<Text>Entrega/retirada: {pedido.dataEntrega}</Text><Text>Total: {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(pedido.totalCentavos / 100)}</Text>{pedido.itens.map((item, i) => <Text key={i}>{item.quantidade} × {item.nomeSnapshot} — {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.totalCentavos / 100)}</Text>)}<Heading level={3}>Atualizações</Heading>{pedido.eventos.map((evento, i) => <Text key={i}>{evento.statusNovo} · {new Date(evento.createdAt).toLocaleString("pt-BR")}</Text>)}</VStack></Card></VStack></main>
}
