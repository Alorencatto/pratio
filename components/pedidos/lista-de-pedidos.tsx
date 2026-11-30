"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { List, ListItem } from "@astryxdesign/core/List"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState } from "react"
import { consultar } from "@/lib/http/cliente"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"

interface PedidoLinha { id: string; numero: number; dataEntrega: string; status: StatusPedido; statusPagamento: string; tipoEntrega: string; totalCentavos: number; cliente: { nome: string; telefone?: string }; itens: { id: string; nomeSnapshot: string; quantidade: number }[] }
interface Pagina { itens: PedidoLinha[]; proximoCursor: string | null }
type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
type LinhaTabela = PedidoLinha & Record<string, unknown>
const STATUS: { value: string; label: string }[] = [{ value: "PENDENTE", label: "Pendente" }, { value: "CONFIRMADO", label: "Confirmado" }, { value: "EM_PRODUCAO", label: "Em produção" }, { value: "PRONTO", label: "Pronto" }, { value: "SAIU_PARA_ENTREGA", label: "Saiu para entrega" }, { value: "ENTREGUE", label: "Entregue" }, { value: "CANCELADO", label: "Cancelado" }]
const BRL = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
const statusVariant = (s: StatusPedido): "success" | "warning" | "error" | "accent" | "neutral" => s === "ENTREGUE" ? "success" : s === "CANCELADO" ? "error" : s === "PRONTO" ? "accent" : s === "PENDENTE" ? "warning" : "neutral"

export function ListaDePedidos({ inicial, papel }: { inicial: Pagina; papel: PapelMembro }) {
  const [pagina, setPagina] = useState(inicial), [busca, setBusca] = useState(""), [status, setStatus] = useState(""), [pagamento, setPagamento] = useState(""), [de, setDe] = useState(""), [ate, setAte] = useState(""), [visao, setVisao] = useState<"lista" | "kanban">("lista"), [erro, setErro] = useState(false), [tentativa, setTentativa] = useState(0)
  const primeira = useRef(true)
  useEffect(() => { if (primeira.current) { primeira.current = false; return }; const timer = setTimeout(async () => { try { const q = new URLSearchParams({ limite: "200", visao }); if (busca) q.set("busca", busca); if (status) q.set("status", status); if (pagamento) q.set("pagamento", pagamento); if (de) q.set("de", de); if (ate) q.set("ate", ate); setPagina(await consultar<Pagina>(`/api/v1/pedidos?${q}`)); setErro(false) } catch { setErro(true) } }, 300); return () => clearTimeout(timer) }, [busca, status, pagamento, de, ate, visao, tentativa])
  const columns: TableColumn<LinhaTabela>[] = [
    { key: "numero", header: "Pedido", renderCell: (p) => <Button label={`#${p.numero}`} variant="ghost" href={`/pedidos/${p.id}`} /> },
    { key: "cliente", header: "Cliente", renderCell: (p) => p.cliente.nome },
    { key: "data", header: "Entrega", renderCell: (p) => p.dataEntrega.split("-").reverse().join("/") },
    { key: "status", header: "Status", renderCell: (p) => <StatusDot label={STATUS.find((s) => s.value === p.status)?.label ?? p.status} variant={statusVariant(p.status)} /> },
    { key: "pagamento", header: "Pagamento", renderCell: (p) => p.statusPagamento },
    { key: "total", header: "Total", renderCell: (p) => BRL(p.totalCentavos) },
  ]
  const permitido = papel !== "ENTREGADOR" ? pagina.itens : pagina.itens.filter((p) => p.tipoEntrega === "ENTREGA" && ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"].includes(p.status))
  return <Layout contentWidth={1200} header={<LayoutHeader hasDivider><HStack gap={3} vAlign="center" wrap="wrap"><Heading level={1}>Pedidos</Heading><HStack gap={2} hAlign="end"><Button label="Novo pedido" variant="primary" href="/pedidos/novo" /><Button label={visao === "lista" ? "Visão kanban" : "Visão lista"} variant="secondary" onClick={() => setVisao(visao === "lista" ? "kanban" : "lista")} /></HStack></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    <HStack gap={3} wrap="wrap" vAlign="end"><TextInput label="Buscar pedido ou cliente" isLabelHidden placeholder="Número ou nome do cliente" startIcon="search" value={busca} onChange={setBusca} /><Selector label="Status" value={status} hasClear onChange={(v) => setStatus(v ?? "")} options={STATUS} /><Selector label="Pagamento" value={pagamento} hasClear onChange={(v) => setPagamento(v ?? "")} options={[{ value: "PENDENTE", label: "Pendente" }, { value: "PARCIAL", label: "Parcial" }, { value: "PAGO", label: "Pago" }, { value: "ESTORNADO", label: "Estornado" }]} /><DateInput label="Entrega a partir de" value={de ? de as DataAstryx : undefined} onChange={(v) => setDe(v ?? "")} hasClear presentation="adaptive-bottom-sheet" /><DateInput label="Até" value={ate ? ate as DataAstryx : undefined} onChange={(v) => setAte(v ?? "")} hasClear presentation="adaptive-bottom-sheet" /></HStack>
    {erro ? <Banner status="error" title="Não foi possível carregar os pedidos" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar novamente" onClick={() => setTentativa((n) => n + 1)} />} /> : null}
    {!permitido.length ? <EmptyState title="Nenhum pedido neste período" description="Ajuste os filtros ou crie um novo pedido." actions={<Button label="Criar pedido" variant="primary" href="/pedidos/novo" />} /> : visao === "lista" ? <Table data={permitido as LinhaTabela[]} columns={columns} idKey="id" hasHover emptyState={<Text>Carregando pedidos…</Text>} /> : <HStack gap={3} wrap="wrap" align="start">{STATUS.map((s) => { const rows = permitido.filter((p) => p.status === s.value); return <Card key={s.value}><VStack gap={2}><Heading level={3}>{s.label} ({rows.length})</Heading><List hasDividers>{rows.map((p) => <ListItem key={p.id} label={`#${p.numero} · ${p.cliente.nome}`} description={`${p.dataEntrega.split("-").reverse().join("/")} · ${BRL(p.totalCentavos)}`} href={`/pedidos/${p.id}`} />)}</List></VStack></Card> })}</HStack>}
    {pagina.proximoCursor ? <Text type="supporting">Exibindo até 200 pedidos. Refine o período para consultar outros.</Text> : null}
  </VStack></LayoutContent>} />
}
