"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from "recharts"

import type { ISODateString } from "@/lib/domain/datas"
import { montarPrevisaoDosProximosDias, type DiaDaPrevisao } from "@/lib/domain/hoje-previsao"
import { dataAmigavel } from "@/lib/domain/rotulos"

import { SecaoDoPainel } from "./secao-do-painel"

type Linha = DiaDaPrevisao & Record<string, unknown>

/**
 * Gráfico de unidades dos próximos 7 dias (#149) com tabela equivalente (WCAG 1.1.1).
 * Usa Recharts (D16) e tokens do tema.
 */
export function GraficoProximosDias({
  hoje,
  previsao,
}: {
  hoje: ISODateString
  previsao: { data: ISODateString; unidades: number }[] | null | undefined
}) {
  const montada = montarPrevisaoDosProximosDias(hoje, previsao)

  if (montada.vazia) {
    return (
      <SecaoDoPainel titulo="Próximos sete dias">
        <EmptyState
          isCompact
          title="Sem previsão para os próximos dias"
          description="Quando houver pedidos nos próximos sete dias, o gráfico aparece aqui."
        />
      </SecaoDoPainel>
    )
  }

  const colunas: TableColumn<Linha>[] = [
    {
      key: "data",
      header: "Dia",
      renderCell: (dia) => `${dia.nomeDoDia} · ${dataAmigavel(dia.data, hoje)}`,
    },
    {
      key: "unidades",
      header: "Unidades",
      renderCell: (dia) => String(dia.unidades),
    },
  ]

  return (
    <SecaoDoPainel titulo="Próximos sete dias" apoio={montada.fraseMaisCheio ?? undefined}>
      <VStack gap={3}>
        <VStack className="pratio-hoje-grafico" gap={0} aria-hidden="true">
          <ResponsiveContainer width="100%" aspect={2.4}>
            <BarChart data={montada.dias} accessibilityLayer aria-label="Unidades a produzir nos próximos sete dias">
              <XAxis dataKey="rotuloCurto" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} width={32} tickLine={false} axisLine={false} />
              <Bar dataKey="unidades" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                {montada.dias.map((dia) => (
                  <Cell
                    key={dia.data}
                    fill={dia.maisCheio ? "var(--color-accent)" : "var(--color-border-strong, var(--color-border))"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VStack>
        <Heading level={3}>Detalhe por dia</Heading>
        <Table data={montada.dias as Linha[]} columns={colunas} idKey="data" density="compact" emptyState={false} />
      </VStack>
    </SecaoDoPainel>
  )
}
