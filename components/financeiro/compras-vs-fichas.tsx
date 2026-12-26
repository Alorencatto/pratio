"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useState } from "react"

import { quantidadeParaLeitura, type LinhaComprasVsFichas } from "@/lib/domain/compras-vs-fichas"
import { formatarNumero } from "@/lib/domain/formatacao"
import { formatarReais } from "@/lib/domain/rotulos"
import type { ResultadoComprasVsFichas } from "@/lib/services/compras-vs-fichas"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

type Linha = LinhaComprasVsFichas & Record<string, unknown>

function unidadeDaLinha(linha: LinhaComprasVsFichas): string {
  const valores = [linha.quantidadePedida, linha.quantidadeRecebida, linha.diferencaQuantidade]
  const grande = valores.some((valor) => {
    const lida = quantidadeParaLeitura(valor, linha.unidadeBase)
    return lida !== null && lida.unidade !== linha.unidadeBase.toLowerCase()
  })
  if (grande && linha.unidadeBase === "G") return "kg"
  if (grande && linha.unidadeBase === "ML") return "L"
  return linha.unidadeBase.toLowerCase()
}

function textoQuantidade(
  quantidade: string | null,
  unidadeLinha: string,
  comSinal = false,
): string {
  if (quantidade === null) return "—"
  const base = Number(quantidade)
  const numero = unidadeLinha === "kg" || unidadeLinha === "L" ? base / 1000 : base
  const corpo = `${formatarNumero(Math.abs(numero), { max: 3 })} ${unidadeLinha}`
  if (!comSinal || numero === 0) return corpo
  return numero > 0 ? `+${corpo}` : `−${corpo}`
}

function moedaOuTraco(centavos: number | null): string {
  return centavos === null ? "—" : formatarReais(centavos)
}

const colunas: TableColumn<Linha>[] = [
  { key: "nome", header: "Insumo", renderCell: (l) => l.nome },
  { key: "unidade", header: "Unidade", renderCell: (l) => unidadeDaLinha(l) },
  {
    key: "quantidadePedida",
    header: "Pedido pela ficha",
    renderCell: (l) => textoQuantidade(l.quantidadePedida, unidadeDaLinha(l)),
  },
  {
    key: "quantidadeRecebida",
    header: "Recebido",
    renderCell: (l) => textoQuantidade(l.quantidadeRecebida, unidadeDaLinha(l)),
  },
  {
    key: "valorFichaCentavos",
    header: "Fichas R$",
    renderCell: (l) => moedaOuTraco(l.valorFichaCentavos),
  },
  {
    key: "valorRecebidoCentavos",
    header: "Compra R$",
    renderCell: (l) => moedaOuTraco(l.valorRecebidoCentavos),
  },
  {
    key: "diferencaQuantidade",
    header: "Diferença",
    renderCell: (l) => textoQuantidade(l.diferencaQuantidade, unidadeDaLinha(l), true),
  },
  {
    key: "diferencaCentavos",
    header: "Diferença R$",
    renderCell: (l) => moedaOuTraco(l.diferencaCentavos),
  },
]

export function ComprasVsFichas({ dados }: { dados: ResultadoComprasVsFichas }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [mostrarTodos, setMostrarTodos] = useState(false)
  const linhas = mostrarTodos ? dados.itens : dados.itens.slice(0, LIMITE_PADRAO_LISTA)
  const cards = [
    ["Fichas pediam", formatarReais(dados.fichasPediamCentavos)],
    ["Compras receberam", dados.comprasReceberamCentavos === null ? "—" : formatarReais(dados.comprasReceberamCentavos)],
    ["Diferença", dados.diferencaCentavos === null ? "—" : formatarReais(dados.diferencaCentavos)],
  ] as const

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>Fichas e compras do período</Heading>
        <Text color="secondary">
          O que as vendas pediam de cada insumo, ao lado do que chegou nas compras.
        </Text>
      </VStack>

      <HStack gap={2} wrap="wrap">
        {cards.map(([nome, valor]) => (
          <Card key={nome}>
            <VStack gap={1}>
              <Text color="secondary">{nome}</Text>
              <Text weight="bold">{valor}</Text>
            </VStack>
          </Card>
        ))}
      </HStack>

      {dados.motivoCompraIndisponivel ? (
        <Banner title={dados.motivoCompraIndisponivel} status="info" collapsible={false} />
      ) : null}

      <Text color="secondary" size="sm">
        {dados.aviso}
      </Text>

      {linhas.length > 0 ? (
        <VStack gap={3}>
          {celular ? (
            <List density="spacious" hasDividers>
              {linhas.map((l) => (
                <ListItem
                  key={l.insumoId}
                  label={l.nome}
                  description={`${textoQuantidade(l.quantidadePedida, unidadeDaLinha(l))} pedidos · ${textoQuantidade(l.quantidadeRecebida, unidadeDaLinha(l))} recebidos · ${textoQuantidade(l.diferencaQuantidade, unidadeDaLinha(l), true)}`}
                  endContent={<Text weight="semibold">{moedaOuTraco(l.diferencaCentavos)}</Text>}
                />
              ))}
            </List>
          ) : (
            <Table data={linhas as Linha[]} columns={colunas} idKey="insumoId" density="balanced" />
          )}
          {dados.itens.length > LIMITE_PADRAO_LISTA ? (
            <Button
              label={mostrarTodos ? "Ver menos" : "Ver todos"}
              variant="secondary"
              onClick={() => setMostrarTodos((v) => !v)}
            />
          ) : null}
        </VStack>
      ) : (
        <Text color="secondary">Nenhum insumo pedido pelas fichas nem recebido em compra neste período.</Text>
      )}
    </VStack>
  )
}
