"use client"

import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts"
import { useCallback } from "react"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import type { listarHistoricoDeInsumo } from "@/lib/services/historico-de-insumo"
import { formatarReais } from "./formatacao"

type Pagina = Awaited<ReturnType<typeof listarHistoricoDeInsumo>>
type Linha = Pagina["itens"][number]
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 })
const origens = { MANUAL: "Manual", COMPRA: "Compra", IMPORTACAO: "Importação" }
const colunas: TableColumn<Linha>[] = [
  { key: "registradoEm", header: "Data", renderCell: (r) => data.format(new Date(r.registradoEm)) },
  { key: "embalagemPrecoCentavos", header: "Embalagem", renderCell: (r) => formatarReais(r.embalagemPrecoCentavos) },
  { key: "embalagemQtde", header: "Quantidade", renderCell: (r) => numero.format(Number(r.embalagemQtde)) },
  { key: "custoPorUnidadeBaseCentavos", header: "Custo unitário", renderCell: (r) => `R$ ${numero.format(Number(r.custoPorUnidadeBaseCentavos) / 100)} / ${r.unidadeBase?.toLowerCase() ?? "unidade desconhecida"}` },
  { key: "variacao", header: "Variação", renderCell: (r) => r.variacao ? `${numero.format(r.variacao.percentual)}%${r.variacao.alerta ? " (alta relevante)" : ""}` : "Sem comparação" },
  { key: "origem", header: "Origem", renderCell: (r) => origens[r.origem] },
]

export function HistoricoDePreco({ id, inicial }: { id: string; inicial: Pagina }) {
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const parametros = new URLSearchParams({ limite: String(limite) })
    if (cursor) parametros.set("cursor", cursor)
    return `/api/v1/insumos/${id}/historico-preco?${parametros}`
  }, [id])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: id, limite: 30, montarUrl })
  const pontos = paginacao.itens.filter((r) => r.unidadeBase === inicial.unidadeBase).reverse().map((r) => ({ custo: Number(r.custoPorUnidadeBaseCentavos) / 100 }))
  return <VStack gap={3}>
    <Heading level={2}>Histórico de preço</Heading>
    <Text>Custo por {inicial.unidadeBase.toLowerCase()}. A tabela mostra os registros do mais recente ao mais antigo.</Text>
    {pontos.length > 1 ? <ResponsiveContainer width="100%" aspect={3}>
      <LineChart data={pontos} accessibilityLayer aria-label="Evolução do custo unitário">
        <YAxis domain={["auto", "auto"]} tickFormatter={(v) => numero.format(v)} />
        <Line type="linear" dataKey="custo" stroke="var(--color-accent)" isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer> : null}
    <Table data={paginacao.itens} columns={colunas} idKey="id" emptyState={false} />
    {!paginacao.itens.length && !paginacao.carregando ? <Text>Nenhum preço registrado.</Text> : null}
    {paginacao.erro ? <Text>Não foi possível carregar o histórico.</Text> : null}
    <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas do histórico de preços" />
  </VStack>
}
