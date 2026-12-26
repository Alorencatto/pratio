"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import type { PreparoConsolidado } from "@/lib/domain/preparo-consolidado"

type Linha = PreparoConsolidado & Record<string, unknown>

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

function textoDaQuantidade(valor: string, unidade: UnidadeDeEntrada): string {
  return `${quantidade.format(Number(valor))} ${unidade.toLowerCase()}`
}

function fornadas(linha: PreparoConsolidado): string {
  return linha.fornadas === 1 ? "1 fornada" : `${linha.fornadas} fornadas`
}

const colunas: TableColumn<Linha>[] = [
  { key: "nome", header: "Receita", renderCell: (l) => l.nome },
  {
    key: "papel",
    header: "Tipo",
    renderCell: (l) => (l.papel === "SUB_RECEITA" ? "Sub-receita" : "Receita"),
  },
  {
    key: "quantidadeNecessaria",
    header: "Necessário",
    renderCell: (l) => textoDaQuantidade(l.quantidadeNecessaria, l.unidade),
  },
  {
    key: "rendimento",
    header: "Rendimento",
    renderCell: (l) => textoDaQuantidade(l.rendimento, l.unidade),
  },
  { key: "fornadas", header: "Fornadas", renderCell: (l) => fornadas(l) },
  { key: "sobra", header: "Sobra", renderCell: (l) => textoDaQuantidade(l.sobra, l.unidade) },
]

/** Lista de preparo por receita, sem custo (#198). */
export function PreparoPorReceita({
  preparos,
  celular,
  titulo,
}: {
  preparos: readonly PreparoConsolidado[]
  celular?: boolean
  titulo?: string
}) {
  const estreito = useMediaQuery("(max-width: 768px)", false)
  const emLista = celular ?? estreito

  if (preparos.length === 0) {
    return (
      <EmptyState
        isCompact
        title="Nenhuma receita neste período"
        description="Os produtos planejados usam só insumos diretos."
      />
    )
  }

  return (
    <VStack gap={3}>
      {titulo ? <Text weight="semibold">{titulo}</Text> : null}
      {emLista ? (
        <List hasDividers>
          {preparos.map((preparo) => (
            <ListItem
              key={preparo.receitaId}
              label={preparo.nome}
              description={`${textoDaQuantidade(preparo.quantidadeNecessaria, preparo.unidade)} · rendimento ${textoDaQuantidade(preparo.rendimento, preparo.unidade)} · sobra ${textoDaQuantidade(preparo.sobra, preparo.unidade)}`}
              endContent={<Text weight="semibold">{fornadas(preparo)}</Text>}
            />
          ))}
        </List>
      ) : (
        <Table data={preparos as Linha[]} columns={colunas} idKey="receitaId" />
      )}
    </VStack>
  )
}
