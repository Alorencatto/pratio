"use client"

import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { VStack } from "@astryxdesign/core/VStack"
import { useRef } from "react"

import {
  agruparPorCategoria,
  agruparPorFornecedor,
  descreverAbatimento,
  descreverEmbalagens,
  formatarQuantidade,
  type AgrupamentoDaLista,
} from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import type { ItemDaListaDeCompras } from "./tipos"

type Linha = ItemDaListaDeCompras & Record<string, unknown>

interface Props {
  itens: ItemDaListaDeCompras[]
  celular: boolean
  /** Itens com chamada em andamento: o checkbox espera a resposta da API. */
  emEnvio: ReadonlySet<string>
  onMarcar: (id: string, comprado: boolean) => void
  agrupamento?: AgrupamentoDaLista
}

const rotuloDaMarcacao = (nome: string) => `Marcar ${nome} como comprado`

function quantidadeDoItem(item: ItemDaListaDeCompras): string {
  const custo = item.custoEstimadoCentavos === undefined ? "" : ` · ${formatarReais(item.custoEstimadoCentavos)}`
  return `${formatarQuantidade(item.quantidadeNecessaria, item.unidade)}${custo}`
}

function LinhaDoCelular({ item, emEnvio, onMarcar }: { item: ItemDaListaDeCompras; emEnvio: boolean; onMarcar: Props["onMarcar"] }) {
  const controle = useRef<HTMLInputElement>(null)
  const detalhes = [descreverEmbalagens(item), descreverAbatimento(item), item.fornecedorPadrao].filter(Boolean).join(" · ")
  return (
    <ListItem
      interactiveRef={item.embalagens > 0 ? controle : undefined}
      startContent={item.embalagens > 0 ? (
        <CheckboxInput
          ref={controle}
          label={rotuloDaMarcacao(item.nome)}
          isLabelHidden
          value={item.comprado}
          isDisabled={emEnvio}
          onChange={(valor) => onMarcar(item.id, valor)}
        />
      ) : null}
      label={item.nome}
      description={detalhes}
      endContent={<Text weight="semibold">{quantidadeDoItem(item)}</Text>}
    />
  )
}

/** Itens agrupados por categoria ou fornecedor (#199): tabela no desktop, lista no celular. */
export function ItensDaLista({ itens, celular, emEnvio, onMarcar, agrupamento = "categoria" }: Props) {
  const mostraCusto = itens.some((i) => i.custoEstimadoCentavos !== undefined)
  const colunas: TableColumn<Linha>[] = [
    {
      key: "comprado",
      header: "Comprado",
      renderCell: (i) => i.embalagens > 0 ? (
        <CheckboxInput
          label={rotuloDaMarcacao(i.nome)}
          isLabelHidden
          value={i.comprado}
          isDisabled={emEnvio.has(i.id)}
          onChange={(valor) => onMarcar(i.id, valor)}
        />
      ) : null,
    },
    { key: "nome", header: "Insumo" },
    { key: "necessidade", header: "Necessidade", renderCell: (i) => formatarQuantidade(i.quantidadeNecessaria, i.unidade) },
    { key: "embalagens", header: "Embalagens", renderCell: (i) => [descreverEmbalagens(i), descreverAbatimento(i)].filter(Boolean).join(" · ") },
    ...(agrupamento === "categoria"
      ? [{ key: "fornecedor", header: "Fornecedor", renderCell: (i: Linha) => i.fornecedorPadrao ?? "" }]
      : [{ key: "categoria", header: "Categoria", renderCell: (i: Linha) => i.categoria ?? "Sem categoria" }]),
    ...(mostraCusto
      ? [
          {
            key: "custo",
            header: "Custo estimado",
            renderCell: (i: Linha) => (i.custoEstimadoCentavos === undefined ? "" : formatarReais(i.custoEstimadoCentavos)),
          },
        ]
      : []),
  ]

  const grupos =
    agrupamento === "fornecedor"
      ? agruparPorFornecedor(itens.map((item) => ({ ...item, fornecedor: item.fornecedorPadrao }))).map((g) => ({
          titulo: g.fornecedor,
          itens: g.itens,
        }))
      : agruparPorCategoria(itens).map((g) => ({ titulo: g.categoria, itens: g.itens }))

  return (
    <VStack gap={5}>
      {grupos.map((grupo) => (
        <VStack key={grupo.titulo} gap={2}>
          <Heading level={3}>{grupo.titulo}</Heading>
          {celular ? (
            <List hasDividers>
              {grupo.itens.map((item) => (
                <LinhaDoCelular key={item.id} item={item} emEnvio={emEnvio.has(item.id)} onMarcar={onMarcar} />
              ))}
            </List>
          ) : (
            <Table data={grupo.itens as Linha[]} columns={colunas} idKey="id" />
          )}
        </VStack>
      ))}
    </VStack>
  )
}
