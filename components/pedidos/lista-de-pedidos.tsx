"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel, ROTULO_STATUS_PAGAMENTO } from "@/lib/domain/rotulos"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { consultar } from "@/lib/http/cliente"

import { KanbanEmAbas } from "./kanban-em-abas"
import {
  REAIS,
  rotuloDoStatus,
  STATUS_DO_PEDIDO,
  varianteDoStatus,
  type PaginaDePedidos,
  type PedidoLinha,
} from "./pedido-linha"
import { QuadroKanban } from "./quadro-kanban"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
type LinhaTabela = PedidoLinha & Record<string, unknown>
type Visao = "lista" | "kanban"

const PAGAMENTOS = (["PENDENTE", "PARCIAL", "PAGO", "ESTORNADO"] as const).map((value) => ({
  value,
  label: ROTULO_STATUS_PAGAMENTO[value],
}))

function urlDaConsulta(f: {
  visao: Visao
  busca: string
  status: string
  pagamento: string
  de: string
  ate: string
}) {
  const q = new URLSearchParams({ limite: "200", visao: f.visao })
  if (f.busca) q.set("busca", f.busca)
  if (f.status) q.set("status", f.status)
  if (f.pagamento) q.set("pagamento", f.pagamento)
  if (f.de) q.set("de", f.de)
  if (f.ate) q.set("ate", f.ate)
  return `/api/v1/pedidos?${q}`
}

export function ListaDePedidos({
  inicial,
  papel,
  hoje,
}: {
  inicial: PaginaDePedidos
  papel: PapelMembro
  hoje: ISODateString
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [pagina, setPagina] = useState(inicial)
  const [busca, setBusca] = useState("")
  const [status, setStatus] = useState("")
  const [pagamento, setPagamento] = useState("")
  const [de, setDe] = useState("")
  const [ate, setAte] = useState("")
  const [visao, setVisao] = useState<Visao>("lista")
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const primeira = useRef(true)

  const url = urlDaConsulta({ visao, busca, status, pagamento, de, ate })
  const carregar = async () => {
    setPagina(await consultar<PaginaDePedidos>(url))
  }

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    const timer = setTimeout(async () => {
      try {
        setPagina(await consultar<PaginaDePedidos>(url))
        setErro(false)
      } catch {
        setErro(true)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [url, tentativa])

  const colunas: TableColumn<LinhaTabela>[] = [
    {
      key: "numero",
      header: "Pedido",
      renderCell: (p) => <Button label={`#${p.numero}`} variant="ghost" href={`/pedidos/${p.id}`} />,
    },
    { key: "cliente", header: "Cliente", renderCell: (p) => p.cliente.nome },
    { key: "data", header: "Entrega", renderCell: (p) => dataAmigavel(p.dataEntrega as ISODateString, hoje) },
    {
      key: "status",
      header: "Status",
      renderCell: (p) => <StatusDot label={rotuloDoStatus(p.status)} variant={varianteDoStatus(p.status)} />,
    },
    {
      key: "pagamento",
      header: "Pagamento",
      renderCell: (p) => ROTULO_STATUS_PAGAMENTO[p.statusPagamento] ?? p.statusPagamento,
    },
    { key: "total", header: "Total", renderCell: (p) => REAIS(p.totalCentavos) },
  ]

  const permitido =
    papel !== "ENTREGADOR"
      ? pagina.itens
      : pagina.itens.filter(
          (p) => p.tipoEntrega === "ENTREGA" && ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"].includes(p.status),
        )

  const cabecalho = (
    <LayoutHeader hasDivider>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Heading level={1}>Pedidos</Heading>
        <HStack gap={2} hAlign="end">
          <Button label="Novo pedido" variant="primary" size="lg" href="/pedidos/novo" />
          <Button
            label={visao === "lista" ? "Visão kanban" : "Visão lista"}
            variant="secondary"
            size="lg"
            onClick={() => setVisao(visao === "lista" ? "kanban" : "lista")}
          />
        </HStack>
      </HStack>
    </LayoutHeader>
  )

  const LinhaFiltros = celular ? VStack : HStack
  const camposDeFiltro = (
    <LinhaFiltros gap={3} wrap={celular ? undefined : "wrap"} vAlign={celular ? undefined : "end"}>
      <TextInput
        label="Buscar pedido ou cliente"
        isLabelHidden
        placeholder="Número ou nome do cliente"
        startIcon="search"
        value={busca}
        onChange={setBusca}
      />
      <Selector label="Status" value={status} hasClear onChange={(v) => setStatus(v ?? "")} options={STATUS_DO_PEDIDO} />
      <Selector label="Pagamento" value={pagamento} hasClear onChange={(v) => setPagamento(v ?? "")} options={PAGAMENTOS} />
      <DateInput
        label="Entrega a partir de"
        value={de ? (de as DataAstryx) : undefined}
        onChange={(v) => setDe(v ?? "")}
        hasClear
        presentation="adaptive-bottom-sheet"
      />
      <DateInput
        label="Até"
        value={ate ? (ate as DataAstryx) : undefined}
        onChange={(v) => setAte(v ?? "")}
        hasClear
        presentation="adaptive-bottom-sheet"
      />
    </LinhaFiltros>
  )

  const corpo = !permitido.length ? (
    <EmptyState
      title="Nenhum pedido neste período"
      description="Ajuste os filtros ou crie um novo pedido."
      actions={<Button label="Criar pedido" variant="primary" size="lg" href="/pedidos/novo" />}
    />
  ) : visao === "lista" ? (
    <Table
      data={permitido as LinhaTabela[]}
      columns={colunas}
      idKey="id"
      hasHover
      emptyState={<Text>Carregando pedidos…</Text>}
    />
  ) : celular ? (
    <KanbanEmAbas pedidos={permitido} papel={papel} hoje={hoje} onAtualizar={carregar} />
  ) : (
    <QuadroKanban pedidos={permitido} papel={papel} hoje={hoje} onAtualizar={carregar} />
  )

  return (
    <Layout
      contentWidth={visao === "kanban" && !celular ? "100%" : 1200}
      header={cabecalho}
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {celular ? (
              <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Filtros</Text>}>
                {camposDeFiltro}
              </Collapsible>
            ) : (
              camposDeFiltro
            )}
            {erro ? (
              <Banner
                status="error"
                title="Não foi possível carregar os pedidos"
                description="Verifique a conexão e tente novamente."
                collapsible={false}
                endContent={<Button label="Tentar novamente" onClick={() => setTentativa((n) => n + 1)} />}
              />
            ) : null}
            {corpo}
            {pagina.proximoCursor ? (
              <Text type="supporting">Exibindo até 200 pedidos. Refine o período para consultar outros.</Text>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
