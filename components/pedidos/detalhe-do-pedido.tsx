import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { List, ListItem } from "@astryxdesign/core/List"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { proximosStatus } from "@/lib/domain/status-pedido"
import { AcoesDoPedido } from "@/components/pedidos/acoes-do-pedido"
import type { obterPedido } from "@/lib/services/pedidos"

type Pedido = NonNullable<Awaited<ReturnType<typeof obterPedido>>>
const ETAPAS: StatusPedido[] = ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]
const rotulo: Record<StatusPedido, string> = { PENDENTE: "Pendente", CONFIRMADO: "Confirmado", EM_PRODUCAO: "Em produção", PRONTO: "Pronto", SAIU_PARA_ENTREGA: "Saiu para entrega", ENTREGUE: "Entregue", CANCELADO: "Cancelado" }
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
const data = (d: Date | string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d))

export function DetalheDoPedido({ pedido, papel }: { pedido: Pedido; papel: PapelMembro }) {
  const verCusto = papel === "DONO" || papel === "GERENTE"
  const podeEditar = ["DONO", "GERENTE", "ATENDENTE"].includes(papel)
  const ativos = proximosStatus(pedido.status, pedido.tipoEntrega, papel)
  const etapa = ETAPAS.indexOf(pedido.status)
  return <Layout contentWidth={1200} header={<LayoutHeader hasDivider><HStack gap={3} wrap="wrap" vAlign="center"><Heading level={1}>Pedido #{pedido.numero}</Heading><StatusDot label={rotulo[pedido.status]} variant={pedido.status === "ENTREGUE" ? "success" : pedido.status === "CANCELADO" ? "error" : pedido.status === "PENDENTE" ? "warning" : "accent"} /><Button label="Voltar aos pedidos" variant="secondary" href="/pedidos" />{podeEditar && ["PENDENTE", "CONFIRMADO"].includes(pedido.status) ? <Button label="Editar pedido" variant="secondary" href={`/pedidos/${pedido.id}/editar`} /> : null}</HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    {pedido.status === "CANCELADO" ? <Banner status="warning" title="Pedido cancelado" description={pedido.canceladoMotivo ?? "O pedido foi cancelado."} collapsible={false} /> : etapa >= 0 ? <Stepper activeStep={etapa} label="Andamento do pedido" density="compact" horizontalOptions={{ minimumStepWidth: 90, collapsedVariant: "withLabelAndControls" }}>{ETAPAS.map((e, index) => <Step key={e} step={index} label={rotulo[e]} />)}</Stepper> : null}
    <Card><VStack gap={4}><Heading level={2}>Ações</Heading><AcoesDoPedido pedido={{ id: pedido.id, status: pedido.status, statusPagamento: pedido.statusPagamento, tipoEntrega: pedido.tipoEntrega, totalCentavos: pedido.totalCentavos, subtotalCentavos: pedido.subtotalCentavos, taxaEntregaCentavos: pedido.taxaEntregaCentavos, descontoCentavos: pedido.descontoCentavos, pagamentos: pedido.pagamentos }} proximos={ativos} podeEditar={podeEditar} podeEstornar={verCusto} />{pedido.custoTotalCentavos !== null ? <VStack gap={2}><Heading level={3}>Resultado estimado</Heading><Text>Custo do pedido: {brl(pedido.custoTotalCentavos)}</Text><Text>Margem: {brl(pedido.margemCentavos ?? 0)}</Text></VStack> : null}</VStack></Card>
    <Card><VStack gap={2}><Heading level={2}>Resumo</Heading><Text>Cliente: {pedido.cliente.nome}{"telefone" in pedido.cliente ? ` · ${pedido.cliente.telefone}` : ""}</Text><Text>Entrega: {pedido.dataEntrega.split("-").reverse().join("/")} · {pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"}</Text>{pedido.enderecoEntrega ? <Text>Endereço: {JSON.stringify(pedido.enderecoEntrega)}</Text> : null}<Text>Pagamento: {pedido.statusPagamento}</Text><Text>Subtotal: {brl(pedido.subtotalCentavos)} · Desconto: {brl(pedido.descontoCentavos)} · Taxa: {brl(pedido.taxaEntregaCentavos)}</Text><Heading level={3}>Total {brl(pedido.totalCentavos)}</Heading>{pedido.observacoes ? <Text>Observações: {pedido.observacoes}</Text> : null}</VStack></Card>
    <Card><VStack gap={2}><Heading level={2}>Itens</Heading><List hasDividers>{pedido.itens.map((i) => <ListItem key={i.id} label={`${i.quantidade} × ${i.nomeSnapshot}`} description={`${brl(i.precoUnitarioCentavos)} cada · total ${brl(i.totalCentavos)}${i.observacao ? ` · ${i.observacao}` : ""}`} />)}</List></VStack></Card>
    {pedido.pagamentos.length ? <Card><VStack gap={2}><Heading level={2}>Pagamentos</Heading><List hasDividers>{pedido.pagamentos.map((p) => <ListItem key={p.id} label={`${p.metodo} · ${brl(p.valorCentavos)}`} description={`${p.status} · ${p.pagoEm ? data(p.pagoEm) : data(p.createdAt)}`} />)}</List></VStack></Card> : null}
    <Card><VStack gap={2}><Heading level={2}>Linha do tempo</Heading><List hasDividers>{pedido.eventos.map((e) => <ListItem key={e.id} label={e.statusNovo ? rotulo[e.statusNovo] : e.tipo} description={`${data(e.createdAt)} · ${e.autorNome}${e.descricao ? ` · ${e.descricao}` : ""}`} />)}</List></VStack></Card>
  </VStack></LayoutContent>} />
}
