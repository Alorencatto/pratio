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
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useCallback, useState } from "react"

import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel, ROTULO_STATUS_PAGAMENTO } from "@/lib/domain/rotulos"
import type { PapelMembro } from "@/lib/generated/prisma/enums"

import { KanbanEmAbas } from "./kanban-em-abas"
import {
  REAIS,
  rotuloDoStatus,
  STATUS_DO_PEDIDO,
  varianteDoStatus,
  type PaginaDePedidos,
} from "./pedido-linha"
import { QuadroKanban } from "./quadro-kanban"
import { Card, CardContent } from "./ui/card"
import { Input } from "./ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
type Visao = "lista" | "kanban"

const PAGAMENTOS = (["PENDENTE", "PARCIAL", "PAGO", "ESTORNADO"] as const).map((value) => ({
  value,
  label: ROTULO_STATUS_PAGAMENTO[value],
}))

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
  const [visao, setVisao] = useState<Visao>("kanban")
  const filtros = useFiltrosDaUrl()
  const busca = filtros.busca
  const status = filtros.obter("status") ?? ""
  const pagamento = filtros.obter("pagamento") ?? ""
  const de = filtros.obter("de") ?? ""
  const ate = filtros.obter("ate") ?? ""
  const chave = `${busca.trim()}|${status}|${pagamento}|${de}|${ate}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ limite: String(limite), visao })
    if (busca.trim()) q.set("busca", busca.trim())
    if (status) q.set("status", status)
    if (pagamento) q.set("pagamento", pagamento)
    if (de) q.set("de", de)
    if (ate) q.set("ate", ate)
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/pedidos?${q}`
  }, [ate, busca, de, pagamento, status, visao])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: 50, montarUrl })
  const carregar = async () => { paginacao.recarregar() }

  const permitido =
    papel !== "ENTREGADOR"
      ? paginacao.itens
      : paginacao.itens.filter(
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
      <label className="grid gap-1.5 text-sm font-medium">
        Buscar pedido ou cliente
        <Input
          type="search"
          placeholder="Número ou nome do cliente"
          value={busca}
          onChange={(evento) => filtros.alterar("busca", evento.target.value)}
        />
      </label>
      <Selector label="Status" value={status} hasClear onChange={(v) => filtros.alterar("status", v)} options={STATUS_DO_PEDIDO} />
      <Selector label="Pagamento" value={pagamento} hasClear onChange={(v) => filtros.alterar("pagamento", v)} options={PAGAMENTOS} />
      <DateInput
        label="Entrega a partir de"
        value={de ? (de as DataAstryx) : undefined}
        onChange={(v) => filtros.alterar("de", v ?? null)}
        hasClear
        presentation="adaptive-bottom-sheet"
      />
      <DateInput
        label="Até"
        value={ate ? (ate as DataAstryx) : undefined}
        onChange={(v) => filtros.alterar("ate", v ?? null)}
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
    <Card>
      <CardContent>
        <Table aria-label="Pedidos">
          <TableHeader>
            <TableRow>
              {["Pedido", "Cliente", "Entrega", "Status", "Pagamento", "Total"].map((titulo) => (
                <TableHead key={titulo} scope="col">{titulo}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {permitido.map((pedido) => (
              <TableRow key={pedido.id}>
                <TableCell><Button label={`#${pedido.numero}`} variant="ghost" href={`/pedidos/${pedido.id}`} /></TableCell>
                <TableCell>{pedido.cliente.nome}</TableCell>
                <TableCell>{dataAmigavel(pedido.dataEntrega as ISODateString, hoje)}</TableCell>
                <TableCell><StatusDot label={rotuloDoStatus(pedido.status)} variant={varianteDoStatus(pedido.status)} /></TableCell>
                <TableCell>{ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento] ?? pedido.statusPagamento}</TableCell>
                <TableCell className="tabular-nums">{REAIS(pedido.totalCentavos)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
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
            {paginacao.erro ? (
              <Banner
                status="error"
                title="Não foi possível carregar os pedidos"
                description="Verifique a conexão e tente novamente."
                collapsible={false}
                endContent={<Button label="Tentar novamente" onClick={paginacao.recarregar} />}
              />
            ) : null}
            {corpo}
            {visao === "lista" ? <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de pedidos" /> : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
