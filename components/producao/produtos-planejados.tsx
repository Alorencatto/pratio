"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"

import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"

import type { ProdutoPlanejado } from "./tipos"

type Linha = ProdutoPlanejado & Record<string, unknown>

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

function porDia(produto: ProdutoPlanejado): string {
  if (produto.porData.length < 2) return produto.porData[0] ? dataBrasileira(produto.porData[0].data) : ""
  return produto.porData.map((d) => `${dataBrasileira(d.data).slice(0, 5)}: ${quantidade.format(d.quantidade)}`).join(" · ")
}

/** Necessidade planejada por produto (total do período e por data). Nunca "produzido" (RF-502, D50). */
export function ProdutosPlanejados({ produtos, celular }: { produtos: ProdutoPlanejado[]; celular: boolean }) {
  if (produtos.length === 0) {
    return (
      <EmptyState
        isCompact
        title="Nada para produzir neste período"
        description="Nenhum pedido com esses status e datas de entrega."
      />
    )
  }
  const mostraCusto = produtos.some((p) => p.custoEstimadoCentavos !== undefined)

  if (celular) {
    return (
      <List hasDividers>
        {produtos.map((produto) => (
          <ListItem
            key={produto.produtoId}
            label={produto.nome}
            description={porDia(produto)}
            endContent={
              <Text weight="semibold">
                {quantidade.format(produto.quantidade)} un
                {produto.custoEstimadoCentavos === undefined ? "" : ` · ${formatarReais(produto.custoEstimadoCentavos)}`}
              </Text>
            }
          />
        ))}
      </List>
    )
  }

  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Produto" },
    { key: "quantidade", header: "Quantidade planejada", renderCell: (p) => `${quantidade.format(p.quantidade)} un` },
    { key: "porData", header: "Por data", renderCell: (p) => porDia(p) },
    ...(mostraCusto
      ? [
          {
            key: "custo",
            header: "Custo estimado",
            renderCell: (p: Linha) => (p.custoEstimadoCentavos === undefined ? "" : formatarReais(p.custoEstimadoCentavos)),
          },
        ]
      : []),
  ]
  return <Table data={produtos as Linha[]} columns={colunas} idKey="produtoId" />
}
