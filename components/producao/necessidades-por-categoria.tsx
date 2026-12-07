"use client"

import { useState } from "react"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Heading, Text } from "@astryxdesign/core/Text"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, useTableGroupedRows, type TableColumn } from "@astryxdesign/core/Table"
import { VStack } from "@astryxdesign/core/VStack"

import {
  chaveDaCategoria,
  separarNecessidadesDeCompra,
} from "@/lib/domain/producao-compras"
import { agruparPorCategoria, descreverAbatimento, descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import type { MotivoDaCompra } from "@/lib/domain/lista-compras"

import type { NecessidadePlanejada } from "./tipos"

/** #140: texto do motivo da compra. */
function textoDoMotivo(motivo: MotivoDaCompra): string | null {
  if (motivo === "reposicao_minimo") return "reposição do mínimo"
  if (motivo === "producao_e_reposicao") return "produção + reposição do mínimo"
  return null
}

type Linha = NecessidadePlanejada & Record<string, unknown> & { categoriaChave: string }

function colunas(mostraCusto: boolean): TableColumn<Linha>[] {
  return [
    { key: "nome", header: "Insumo", renderCell: (n) => n.nome },
    {
      key: "necessidade",
      header: "Necessidade",
      renderCell: (n) => (n.insumoId ? formatarQuantidade(n.quantidadeNecessaria, n.unidade) : ""),
    },
    {
      key: "motivo",
      header: "",
      renderCell: (n) => {
        const texto = n.insumoId ? textoDoMotivo(n.motivo) : null
        return texto ?? ""
      },
    },
    {
      key: "embalagens",
      header: "Embalagens",
      renderCell: (n) =>
        n.insumoId
          ? `${n.embalagens} ${n.embalagens === 1 ? "embalagem" : "embalagens"}`
          : "",
    },
    ...(mostraCusto
      ? [
          {
            key: "custo",
            header: "Custo estimado",
            renderCell: (n: Linha) =>
              n.insumoId && n.custoEstimadoCentavos !== undefined
                ? formatarReais(n.custoEstimadoCentavos)
                : "",
          },
        ]
      : []),
  ]
}

function ListaMobile({ itens, mostraCusto }: { itens: NecessidadePlanejada[]; mostraCusto: boolean }) {
  return (
    <VStack gap={4}>
      {agruparPorCategoria(itens).map((grupo) => (
        <VStack key={grupo.categoria} gap={2}>
          <Heading level={3}>{grupo.categoria}</Heading>
          <List hasDividers>
            {grupo.itens.map((n) => {
              const motivo = textoDoMotivo(n.motivo)
              return (
                <ListItem
                  key={n.insumoId}
                  href={`/insumos/${n.insumoId}`}
                  label={n.nome}
                  description={[descreverEmbalagens(n), descreverAbatimento(n), motivo].filter(Boolean).join(" · ")}
                  endContent={
                    <Text weight="semibold">
                      {formatarQuantidade(n.quantidadeNecessaria, n.unidade)}
                      {mostraCusto && n.custoEstimadoCentavos !== undefined
                        ? ` · ${formatarReais(n.custoEstimadoCentavos)}`
                        : ""}
                    </Text>
                  }
                />
              )
            })}
          </List>
        </VStack>
      ))}
    </VStack>
  )
}

function TabelaAgrupada({ itens, mostraCusto }: { itens: NecessidadePlanejada[]; mostraCusto: boolean }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const linhas: Linha[] = itens.map((item) => ({
    ...item,
    categoriaChave: chaveDaCategoria(item.categoria),
  }))
  const grouped = useTableGroupedRows({
    data: linhas,
    groupBy: (row) => row.categoriaChave,
    collapsedGroups: collapsed,
    onToggleGroup: (key) =>
      setCollapsed((atual) => {
        const proximo = new Set(atual)
        if (proximo.has(key)) proximo.delete(key)
        else proximo.add(key)
        return proximo
      }),
    getRowKey: (row) => row.insumoId,
    renderGroupHeader: (grupo, total) => (
      <Text weight="semibold">
        {grupo} ({total})
      </Text>
    ),
  })

  return (
    <Table
      data={grouped.data}
      columns={colunas(mostraCusto)}
      idKey={grouped.idKey}
      plugins={{ grouped: grouped.plugin }}
    />
  )
}

function ListaCobertos({ cobertos }: { cobertos: NecessidadePlanejada[] }) {
  const rotulo =
    cobertos.length === 1
      ? "1 item já está no estoque"
      : `${cobertos.length} itens já estão no estoque`

  return (
    <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{rotulo}</Text>}>
      <List hasDividers density="compact">
        {cobertos.map((n) => (
          <ListItem
            key={n.insumoId}
            href={`/insumos/${n.insumoId}`}
            label={n.nome}
            description={[descreverAbatimento(n), n.categoria ?? undefined].filter(Boolean).join(" · ")}
            endContent={
              <Text color="secondary">{formatarQuantidade(n.quantidadeNecessaria, n.unidade)}</Text>
            }
          />
        ))}
      </List>
    </Collapsible>
  )
}

/**
 * O que comprar na Produção (RF-503 / #144): faltantes no topo, cobertos recolhidos.
 * Uma tabela agrupada por categoria; fornecedor fica no detalhe do insumo.
 */
export function NecessidadesPorCategoria({
  necessidades,
  celular,
}: {
  necessidades: NecessidadePlanejada[]
  celular: boolean
}) {
  if (necessidades.length === 0) {
    return (
      <EmptyState
        isCompact
        title="Nada para comprar neste período"
        description="Os produtos do período não têm ficha técnica com insumos, ou não há pedidos."
      />
    )
  }

  const { faltantes, cobertos } = separarNecessidadesDeCompra(necessidades)
  const mostraCusto = necessidades.some((n) => n.custoEstimadoCentavos !== undefined)

  return (
    <VStack gap={4}>
      {faltantes.length === 0 ? (
        <EmptyState
          isCompact
          title="Nada para comprar neste período"
          description="Tudo o que a produção pede já está coberto pelo estoque."
        />
      ) : celular ? (
        <ListaMobile itens={faltantes} mostraCusto={mostraCusto} />
      ) : (
        <TabelaAgrupada itens={faltantes} mostraCusto={mostraCusto} />
      )}
      {cobertos.length > 0 ? <ListaCobertos cobertos={cobertos} /> : null}
    </VStack>
  )
}
