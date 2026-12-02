"use client"

import { useState } from "react"
import { Button } from "@astryxdesign/core/Button"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts"
import { consultar } from "@/lib/http/cliente"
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
  const [pagina, setPagina] = useState(inicial)
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(false)
  async function carregarMais() {
    if (!pagina.proximoCursor) return
    setCarregando(true)
    setErro("")
    try {
      const nova = await consultar<Pagina>(`/api/v1/insumos/${id}/historico-preco?cursor=${encodeURIComponent(pagina.proximoCursor)}`)
      setPagina({ ...nova, itens: [...pagina.itens, ...nova.itens] })
    } catch {
      setErro("Não foi possível carregar mais registros.")
    } finally { setCarregando(false) }
  }
  const pontos = pagina.itens.filter((r) => r.unidadeBase === pagina.unidadeBase).reverse().map((r) => ({ custo: Number(r.custoPorUnidadeBaseCentavos) / 100 }))
  return <VStack gap={3}>
    <Heading level={2}>Histórico de preço</Heading>
    <Text>Custo por {pagina.unidadeBase.toLowerCase()}. A tabela mostra os registros do mais recente ao mais antigo.</Text>
    {pontos.length > 1 ? <ResponsiveContainer width="100%" aspect={3}>
      <LineChart data={pontos} accessibilityLayer aria-label="Evolução do custo unitário">
        <YAxis domain={["auto", "auto"]} tickFormatter={(v) => numero.format(v)} />
        <Line type="linear" dataKey="custo" stroke="var(--color-accent)" isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer> : null}
    <Table data={pagina.itens} columns={colunas} idKey="id" emptyState={false} />
    {!pagina.itens.length ? <Text>Nenhum preço registrado.</Text> : null}
    {erro ? <Text>{erro}</Text> : null}
    {pagina.proximoCursor ? <Button label="Carregar mais preços" onClick={carregarMais} isLoading={carregando} /> : null}
  </VStack>
}
