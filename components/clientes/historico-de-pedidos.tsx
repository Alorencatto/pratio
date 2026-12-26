"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"

import type { ISODateString } from "@/lib/domain/datas"
import {
  corDoStatus,
  dataAmigavel,
  formatarReais,
  ROTULO_CANAL_PEDIDO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import type {
  CanalPedido,
  StatusPagamentoPedido,
  StatusPedido,
  TipoEntrega,
} from "@/lib/generated/prisma/enums"

export interface PedidoHistoricoItem {
  id: string
  numero: number
  status: StatusPedido
  statusPagamento: StatusPagamentoPedido
  canal: CanalPedido
  tipoEntrega: TipoEntrega
  dataEntrega: ISODateString
  totalCentavos: number
  totalItens: number
  criadoViaMcp?: boolean
}

type LinhaPedido = PedidoHistoricoItem & Record<string, unknown>

export function HistoricoDePedidosCliente({
  resumo,
  pedidos,
  hoje,
  temMais,
  carregandoMais,
  onCarregarMais,
}: {
  resumo: {
    totalPedidosElegiveis: number
    totalPedidosCancelados: number
    totalGastoCentavos: number
    criterio: string
  }
  pedidos: PedidoHistoricoItem[]
  hoje: ISODateString
  temMais: boolean
  carregandoMais: boolean
  onCarregarMais: () => void
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)

  const colunasPedidos: TableColumn<LinhaPedido>[] = [
    {
      key: "numero",
      header: "Pedido",
      renderCell: (p) => <Link href={`/pedidos/${p.id}`}>#{p.numero}</Link>,
    },
    {
      key: "data",
      header: "Entrega",
      renderCell: (p) => dataAmigavel(p.dataEntrega, hoje),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (p) => (
        <StatusDot variant={corDoStatus(p.status)} label={ROTULO_STATUS_PEDIDO[p.status]} />
      ),
    },
    {
      key: "canal",
      header: "Canal",
      renderCell: (p) =>
        p.criadoViaMcp ? `${ROTULO_CANAL_PEDIDO[p.canal]} · via MCP` : ROTULO_CANAL_PEDIDO[p.canal],
    },
    {
      key: "pagamento",
      header: "Pagamento",
      renderCell: (p) => ROTULO_STATUS_PAGAMENTO[p.statusPagamento],
    },
    {
      key: "total",
      header: "Total",
      renderCell: (p) => formatarReais(p.totalCentavos),
    },
  ]

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Histórico de pedidos</Heading>
        <HStack gap={4} wrap="wrap">
          <Text>Pedidos válidos: {resumo.totalPedidosElegiveis}</Text>
          <Text>Total gasto: {formatarReais(resumo.totalGastoCentavos)}</Text>
          {resumo.totalPedidosCancelados > 0 ? (
            <Text color="secondary">Cancelados: {resumo.totalPedidosCancelados}</Text>
          ) : null}
        </HStack>
        <Text type="supporting">{resumo.criterio}</Text>

        {pedidos.length === 0 ? (
          <EmptyState
            isCompact
            title="Nenhum pedido ainda"
            description="Os pedidos deste cliente aparecerão aqui."
          />
        ) : celular ? (
          <List hasDividers>
            {pedidos.map((p) => (
              <ListItem
                key={p.id}
                href={`/pedidos/${p.id}`}
                label={`Pedido #${p.numero} · ${formatarReais(p.totalCentavos)}`}
                description={`${dataAmigavel(p.dataEntrega, hoje)} · ${p.criadoViaMcp ? `${ROTULO_CANAL_PEDIDO[p.canal]} · via MCP` : ROTULO_CANAL_PEDIDO[p.canal]} · ${ROTULO_STATUS_PAGAMENTO[p.statusPagamento]}`}
                endContent={
                  <StatusDot
                    variant={corDoStatus(p.status)}
                    label={ROTULO_STATUS_PEDIDO[p.status]}
                  />
                }
              />
            ))}
          </List>
        ) : (
          <Table data={pedidos as LinhaPedido[]} columns={colunasPedidos} idKey="id" hasHover />
        )}

        {temMais ? (
          <HStack hAlign="center">
            <Button
              label={carregandoMais ? "Carregando…" : "Carregar mais pedidos"}
              variant="secondary"
              isLoading={carregandoMais}
              onClick={onCarregarMais}
            />
          </HStack>
        ) : null}
      </VStack>
    </Card>
  )
}
