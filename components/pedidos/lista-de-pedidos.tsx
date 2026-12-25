"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useCallback } from "react"

import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { LegendaDeStatus } from "@/components/comuns/legenda-de-status"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel, ROTULO_STATUS_PAGAMENTO } from "@/lib/domain/rotulos"
import { proximosStatus } from "@/lib/domain/status-pedido"
import type { PapelMembro, TipoEntrega } from "@/lib/generated/prisma/enums"
import { postar } from "@/lib/http/cliente"

import { KanbanEmAbas } from "./kanban-em-abas"
import { consultaEfetiva, type PeriodoDeAtalho } from "./periodo-dos-pedidos"
import {
  REAIS,
  resumoDosItens,
  rotuloCurtoDoAvanco,
  rotuloDoAvanco,
  rotuloDoStatus,
  STATUS_DO_PEDIDO,
  varianteDoPagamento,
  varianteDoStatus,
  type PaginaDePedidos,
  type PedidoLinha,
} from "./pedido-linha"
import { QuadroKanban } from "./quadro-kanban"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
type LinhaTabela = PedidoLinha & Record<string, unknown>

const PAGAMENTOS = (["PENDENTE", "PARCIAL", "PAGO", "ESTORNADO"] as const).map((value) => ({
  value,
  label: ROTULO_STATUS_PAGAMENTO[value],
}))

const ATALHOS: { value: PeriodoDeAtalho; label: string }[] = [
  { value: "hoje", label: "Hoje" },
  { value: "amanha", label: "Amanhã" },
  { value: "semana", label: "7 dias" },
  { value: "todos", label: "Todos" },
]

export function ListaDePedidos({ inicial, papel, hoje }: { inicial: PaginaDePedidos; papel: PapelMembro; hoje: ISODateString }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const avisar = useToast()
  const filtros = useFiltrosDaUrl()
  const efetivo = consultaEfetiva({
    periodo: filtros.obter("periodo"),
    de: filtros.obter("de"),
    ate: filtros.obter("ate"),
    visao: filtros.obter("visao"),
  }, hoje)
  const busca = filtros.busca
  const status = filtros.obter("status") ?? ""
  const pagamento = filtros.obter("pagamento") ?? ""
  const chave = `${busca.trim()}|${status}|${pagamento}|${efetivo.de ?? ""}|${efetivo.ate ?? ""}|${efetivo.periodo}|${efetivo.visao}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ limite: String(limite), visao: efetivo.visao })
    if (busca.trim()) q.set("busca", busca.trim())
    if (status) q.set("status", status)
    if (pagamento) q.set("pagamento", pagamento)
    if (efetivo.de) q.set("de", efetivo.de)
    if (efetivo.ate) q.set("ate", efetivo.ate)
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/pedidos?${q}`
  }, [busca, efetivo.ate, efetivo.de, efetivo.visao, pagamento, status])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: efetivo.limite, montarUrl })

  const permitido = papel !== "ENTREGADOR"
    ? paginacao.itens
    : paginacao.itens.filter((pedido) => pedido.tipoEntrega === "ENTREGA" && ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"].includes(pedido.status))
  const filtroEstreito = Boolean(busca.trim() || status || pagamento || efetivo.periodo === "personalizado")

  function escolherPeriodo(valor: string) {
    // Um atalho por vez: limpa datas manuais e grava o período escolhido.
    filtros.definir({ periodo: valor || "semana", de: null, ate: null })
  }

  function escolherVisao(valor: string) {
    filtros.definir({ visao: valor === "kanban" ? null : valor })
  }

  async function avancar(pedido: PedidoLinha) {
    const seguinte = proximosStatus(pedido.status, pedido.tipoEntrega as TipoEntrega, papel).find((destino) => destino !== "CANCELADO")
    if (!seguinte) return
    try {
      await postar(`/api/v1/pedidos/${pedido.id}/status`, { para: seguinte })
      await paginacao.recarregar()
      avisar({ body: `Pedido #${pedido.numero} movido para ${rotuloDoStatus(seguinte).toLocaleLowerCase("pt-BR")}.`, uniqueID: `lista-movido-${pedido.id}` })
    } catch (causa) {
      avisar({ body: causa instanceof Error ? causa.message : "Não foi possível mover o pedido.", type: "error", uniqueID: `lista-erro-${pedido.id}` })
    }
  }

  const campos = (
    <HStack gap={3} wrap="wrap" vAlign="end" hAlign="start">
      <TextInput label="Buscar pedido ou cliente" isLabelHidden placeholder="Buscar pedido ou cliente" startIcon="search" value={busca} onChange={(valor) => filtros.alterar("busca", valor || null)} />
      <Selector label="Status" value={status || null} hasClear placeholder="Todos os status" onChange={(valor) => filtros.alterar("status", valor)} options={STATUS_DO_PEDIDO} />
      <Selector label="Pagamento" value={pagamento || null} hasClear placeholder="Todos os pagamentos" onChange={(valor) => filtros.alterar("pagamento", valor)} options={PAGAMENTOS} />
      <DateInput label="Entrega a partir de" value={efetivo.de ? (efetivo.de as DataAstryx) : undefined} onChange={(valor) => filtros.definir({ periodo: null, de: valor ?? null, ate: efetivo.ate ?? null })} hasClear presentation="adaptive-bottom-sheet" />
      <DateInput label="Até" value={efetivo.ate ? (efetivo.ate as DataAstryx) : undefined} onChange={(valor) => filtros.definir({ periodo: null, de: efetivo.de ?? null, ate: valor ?? null })} hasClear presentation="adaptive-bottom-sheet" />
    </HStack>
  )

  const colunas: TableColumn<LinhaTabela>[] = [
    { key: "numero", header: "Pedido", renderCell: (item) => (
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Link href={`/pedidos/${item.id}`} weight="semibold">{`#${item.numero}`}</Link>
        {item.canal === "IFOOD" ? <Badge label="iFood" variant="orange" /> : null}
        {item.criadoViaMcp ? <Badge label="Manual · via MCP" variant="neutral" /> : null}
      </HStack>
    ) },
    { key: "cliente", header: "Cliente", renderCell: (item) => item.cliente.nome },
    { key: "entrega", header: "Entrega", renderCell: (item) => `${dataAmigavel(item.dataEntrega as ISODateString, hoje)} · ${item.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"}` },
    { key: "itens", header: "Itens", renderCell: (item) => resumoDosItens(item.itens) },
    { key: "status", header: "Status", renderCell: (item) => <RotuloDeStatus rotulo={rotuloDoStatus(item.status)} variant={varianteDoStatus(item.status)} /> },
    { key: "pagamento", header: "Pagamento", renderCell: (item) => <RotuloDeStatus rotulo={ROTULO_STATUS_PAGAMENTO[item.statusPagamento] ?? item.statusPagamento} variant={varianteDoPagamento(item.statusPagamento)} /> },
    { key: "total", header: "Total", renderCell: (item) => REAIS(item.totalCentavos) },
    { key: "acao", header: "Ações", renderCell: (item) => {
      const avanco = rotuloCurtoDoProximoPasso(item, papel)
      return avanco ? <Button label={avanco} variant="secondary" size="sm" onClick={() => void avancar(item)} /> : null
    } },
  ]

  const corpo = permitido.length === 0 ? (
    paginacao.carregando ? null : filtroEstreito ? (
      <EmptyState
        title={busca.trim() ? `Nenhum pedido encontrado para “${busca.trim()}”` : "Nenhum pedido encontrado"}
        description="Tente outro termo de busca, mude o período ou limpe os filtros."
        actions={<Button label="Limpar filtros" variant="secondary" onClick={() => filtros.limpar(["busca", "status", "pagamento", "de", "ate", "periodo"])} />}
      />
    ) : (
      <EmptyState
        title={tituloDoVazio(efetivo.periodo)}
        description={efetivo.periodo === "todos" ? "Cadastre o primeiro pedido para acompanhar a produção." : "A entrega de um pedido novo cai nos próximos dias, e essa janela já inclui esse pedido."}
        actions={<HStack gap={2}>{efetivo.periodo === "todos" ? null : <Button label="Ver todos" variant="secondary" onClick={() => escolherPeriodo("todos")} />}<Button label="Criar pedido" variant="primary" href="/pedidos/novo" /></HStack>}
      />
    )
  ) : efetivo.visao === "lista" ? (
    celular ? (
      <VStack gap={2}>
        {permitido.map((pedido) => {
          const avanco = rotuloDoProximoPasso(pedido, papel)
          return (
            <CartaoDeLista
              key={pedido.id}
              titulo={`#${pedido.numero} · ${pedido.cliente.nome}`}
              subtitulo={`${dataAmigavel(pedido.dataEntrega as ISODateString, hoje)} · ${pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"} · ${ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento]}${pedido.criadoViaMcp ? " · Manual · via MCP" : ""}`}
              descricao={resumoDosItens(pedido.itens)}
              valor={REAIS(pedido.totalCentavos)}
              status={{ label: rotuloDoStatus(pedido.status), variant: varianteDoStatus(pedido.status) }}
              href={`/pedidos/${pedido.id}`}
              acoes={avanco ? [{ id: "avancar", label: avanco, onClick: () => void avancar(pedido) }] : undefined}
            />
          )
        })}
      </VStack>
    ) : (
      <Table data={permitido as LinhaTabela[]} columns={colunas} idKey="id" hasHover emptyState={<Text>Carregando…</Text>} />
    )
  ) : celular ? (
    <KanbanEmAbas pedidos={permitido} papel={papel} hoje={hoje} onAtualizar={paginacao.recarregar} />
  ) : (
    <QuadroKanban pedidos={permitido} papel={papel} hoje={hoje} onAtualizar={paginacao.recarregar} />
  )

  return (
    <Layout
      contentWidth={efetivo.visao === "kanban" && !celular ? "100%" : 1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <Heading level={1}>Pedidos</Heading>
            <HStack gap={2} hAlign="end" wrap="wrap" vAlign="center">
              <SegmentedControl label="Visão dos pedidos" value={efetivo.visao} onChange={escolherVisao} size="sm">
                <SegmentedControlItem value="kanban" label="Kanban" />
                <SegmentedControlItem value="lista" label="Lista" />
              </SegmentedControl>
              <Button label="Novo pedido" variant="primary" href="/pedidos/novo" />
            </HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <HStack gap={3} vAlign="center" wrap="wrap" hAlign="start">
              <SegmentedControl
                label="Período de entrega"
                value={efetivo.periodo === "personalizado" ? "personalizado" : efetivo.periodo}
                onChange={escolherPeriodo}
                size="sm"
              >
                {ATALHOS.map((atalho) => <SegmentedControlItem key={atalho.value} value={atalho.value} label={atalho.label} />)}
              </SegmentedControl>
            </HStack>
            {celular ? <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Filtros</Text>}>{campos}</Collapsible> : campos}
            {paginacao.erro ? (
              <Banner status="error" title="Não foi possível carregar os pedidos" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar de novo" variant="secondary" onClick={paginacao.recarregar} />} />
            ) : null}
            {paginacao.carregando ? <Text>{efetivo.visao === "lista" ? "Atualizando lista…" : "Atualizando quadro…"}</Text> : null}
            {efetivo.visao === "kanban" && paginacao.temProxima ? (
              <Banner status="warning" title="Há mais pedidos neste período" description="O quadro mostra os primeiros 100. Estreite as datas ou abra a lista para ver o restante." collapsible={false} />
            ) : null}
            {permitido.length > 0 ? (
              <LegendaDeStatus
                titulo="Legenda"
                itens={[
                  { variant: "warning", label: "Pendente", descricao: "Aguardando confirmação" },
                  { variant: "accent", label: "Em andamento", descricao: "Confirmado, em produção ou a caminho" },
                  { variant: "success", label: "Concluído", descricao: "Pronto ou entregue" },
                  { variant: "error", label: "Cancelado / estorno", descricao: "Cancelado ou pagamento estornado" },
                  { variant: "neutral", label: "Pagamento pendente", descricao: "Aguardando pagamento" },
                ]}
              />
            ) : null}
            {corpo}
            {efetivo.visao === "lista" ? (
              <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de pedidos" totalItens={paginacao.total} itensNaPagina={paginacao.itens.length} />
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}

function tituloDoVazio(periodo: string) {
  if (periodo === "hoje") return "Nenhum pedido para hoje"
  if (periodo === "amanha") return "Nenhum pedido para amanhã"
  if (periodo === "todos") return "Nenhum pedido cadastrado"
  if (periodo === "personalizado") return "Nenhum pedido neste período"
  return "Nenhum pedido nos próximos 7 dias"
}

function rotuloDoProximoPasso(pedido: PedidoLinha, papel: PapelMembro) {
  const seguinte = proximosStatus(pedido.status, pedido.tipoEntrega as TipoEntrega, papel).find((destino) => destino !== "CANCELADO")
  return seguinte ? rotuloDoAvanco(seguinte) : null
}

function rotuloCurtoDoProximoPasso(pedido: PedidoLinha, papel: PapelMembro) {
  const seguinte = proximosStatus(pedido.status, pedido.tipoEntrega as TipoEntrega, papel).find((destino) => destino !== "CANCELADO")
  return seguinte ? rotuloCurtoDoAvanco(seguinte) : null
}

function RotuloDeStatus({ rotulo, variant }: { rotulo: string; variant: "neutral" | "accent" | "warning" | "success" | "error" }) {
  return (
    <HStack gap={2} vAlign="center">
      <StatusDot label={rotulo} variant={variant} />
      <Text>{rotulo}</Text>
    </HStack>
  )
}
