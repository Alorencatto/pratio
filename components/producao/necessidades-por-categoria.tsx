"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Heading, Text } from "@astryxdesign/core/Text"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { VStack } from "@astryxdesign/core/VStack"

import { agruparPorCategoria, descreverAbatimento, descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"

import type { NecessidadePlanejada } from "./tipos"

type Linha = NecessidadePlanejada & Record<string, unknown>

function colunas(mostraCusto: boolean): TableColumn<Linha>[] {
  return [
    { key: "nome", header: "Insumo" },
    { key: "necessidade", header: "Necessidade", renderCell: (n) => formatarQuantidade(n.quantidadeNecessaria, n.unidade) },
    { key: "embalagens", header: "Embalagens", renderCell: (n) => n.embalagens === 0 ? "Coberto pelo estoque" : `${n.embalagens} ${n.embalagens === 1 ? "embalagem" : "embalagens"}` },
    { key: "fornecedor", header: "Fornecedor", renderCell: (n) => n.fornecedorPadrao ?? "" },
    ...(mostraCusto
      ? [
          {
            key: "custo",
            header: "Custo estimado",
            renderCell: (n: Linha) => (n.custoEstimadoCentavos === undefined ? "" : formatarReais(n.custoEstimadoCentavos)),
          },
        ]
      : []),
  ]
}

/** Insumos por categoria, com embalagens inteiras a comprar. Custo só quando a API enviou (Dono e Gerente). */
export function NecessidadesPorCategoria({ necessidades, celular }: { necessidades: NecessidadePlanejada[]; celular: boolean }) {
  if (necessidades.length === 0) {
    return (
      <EmptyState
        isCompact
        title="Nada para comprar neste período"
        description="Os produtos do período não têm ficha técnica com insumos, ou não há pedidos."
      />
    )
  }
  const mostraCusto = necessidades.some((n) => n.custoEstimadoCentavos !== undefined)

  return (
    <VStack gap={5}>
      {agruparPorCategoria(necessidades).map((grupo) => (
        <VStack key={grupo.categoria} gap={2}>
          <Heading level={3}>{grupo.categoria}</Heading>
          {celular ? (
            <List hasDividers>
              {grupo.itens.map((n) => (
                <ListItem
                  key={n.insumoId}
                  label={n.nome}
                  description={[descreverEmbalagens(n), descreverAbatimento(n)].filter(Boolean).join(" · ")}
                  endContent={
                    <Text weight="semibold">
                      {formatarQuantidade(n.quantidadeNecessaria, n.unidade)}
                      {n.custoEstimadoCentavos === undefined ? "" : ` · ${formatarReais(n.custoEstimadoCentavos)}`}
                    </Text>
                  }
                />
              ))}
            </List>
          ) : (
            <Table data={grupo.itens as Linha[]} columns={colunas(mostraCusto)} idKey="insumoId" />
          )}
        </VStack>
      ))}
    </VStack>
  )
}
