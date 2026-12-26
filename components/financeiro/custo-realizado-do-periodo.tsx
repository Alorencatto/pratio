"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { ROTULO_CAUSA_DESVIO } from "@/lib/domain/custo-realizado"
import { formatarPercentual, formatarReais } from "@/lib/domain/rotulos"
import type { ResultadoCustoRealizadoDoPeriodo } from "@/lib/services/custo-realizado"

type LinhaOrdem = ResultadoCustoRealizadoDoPeriodo["ordens"][number] & Record<string, unknown>
type LinhaProduto = ResultadoCustoRealizadoDoPeriodo["produtos"][number] & Record<string, unknown>

const colunasOrdens: TableColumn<LinhaOrdem>[] = [
  { key: "data", header: "Ordem", renderCell: (l) => l.data },
  { key: "custoPlanejadoCentavos", header: "Custo planejado", renderCell: (l) => formatarReais(l.custoPlanejadoCentavos) },
  { key: "custoRealizadoCentavos", header: "Custo realizado", renderCell: (l) => formatarReais(l.custoRealizadoCentavos) },
  {
    key: "causas",
    header: "Causa do desvio",
    renderCell: (l) => l.causas.length === 0 ? "—" : l.causas.map((c) => ROTULO_CAUSA_DESVIO[c]).join(", "),
  },
]

const colunasProdutos: TableColumn<LinhaProduto>[] = [
  { key: "nome", header: "Produto", renderCell: (l) => l.nome },
  {
    key: "margemPlanejadaPercent",
    header: "Margem planejada",
    renderCell: (l) => l.margemPlanejadaPercent === null ? "—" : formatarPercentual(l.margemPlanejadaPercent),
  },
  {
    key: "margemRealizadaPercent",
    header: "Margem realizada",
    renderCell: (l) => l.margemRealizadaPercent === null ? "—" : formatarPercentual(l.margemRealizadaPercent),
  },
  {
    key: "causas",
    header: "Causa do desvio",
    renderCell: (l) => {
      const causas = l.causas.map((c) => ROTULO_CAUSA_DESVIO[c]).join(", ")
      const selo = l.usouCustoCadastrado ? "Custo cadastrado" : ""
      return [causas, selo].filter(Boolean).join(" · ") || "—"
    },
  },
]

export function CustoRealizadoDoPeriodo({ realizado }: { realizado: ResultadoCustoRealizadoDoPeriodo }) {
  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>Custo realizado das ordens</Heading>
        <Text color="secondary">
          Soma das ordens {formatarReais(realizado.somaOrdensCentavos)}
          {realizado.naoAtribuidoCentavos > 0
            ? ` · fora das ordens ${formatarReais(realizado.naoAtribuidoCentavos)}`
            : ""}
          {` · total ${formatarReais(realizado.totalRealizadoCentavos)}`}
        </Text>
      </VStack>
      {realizado.fechaComCmvReal ? null : (
        <Banner
          title="A soma das ordens não fechou com o CMV realizado do período."
          status="warning"
          collapsible={false}
        />
      )}
      {realizado.ordens.length > 0 ? (
        <Table data={realizado.ordens as LinhaOrdem[]} columns={colunasOrdens} idKey="ordemProducaoId" />
      ) : (
        <Text color="secondary">Nenhuma ordem com custo realizado no período.</Text>
      )}
      {realizado.produtos.length > 0 ? (
        <VStack gap={2}>
          <Heading level={3}>Margem realizada por produto</Heading>
          <Table data={realizado.produtos as LinhaProduto[]} columns={colunasProdutos} idKey="produtoId" />
        </VStack>
      ) : null}
    </VStack>
  )
}
