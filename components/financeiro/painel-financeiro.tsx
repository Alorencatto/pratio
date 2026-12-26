"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { CmvDoPeriodo } from "@/components/financeiro/cmv-do-periodo"
import { ComprasVsFichas } from "@/components/financeiro/compras-vs-fichas"
import { CustoRealizadoDoPeriodo } from "@/components/financeiro/custo-realizado-do-periodo"
import { FechamentoDoPeriodo } from "@/components/financeiro/fechamento-do-periodo"
import { primeiroDiaDoMes } from "@/lib/domain/fechamento"
import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import { esquemaPeriodoFinanceiro } from "@/lib/schemas/financeiro"
import type { ResultadoCmv } from "@/lib/services/cmv"
import type { ResultadoComprasVsFichas } from "@/lib/services/compras-vs-fichas"
import type {
  obterFechamentoFinanceiro,
  obterMargensFinanceiras,
  obterResumoFinanceiro,
} from "@/lib/services/financeiro"
import { somarDias, type ISODateString } from "@/lib/domain/datas"

type Resumo = Awaited<ReturnType<typeof obterResumoFinanceiro>>
type Margens = Awaited<ReturnType<typeof obterMargensFinanceiras>>
type Fechamento = Awaited<ReturnType<typeof obterFechamentoFinanceiro>>
type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
type LinhaDeMargem = Margens["porProduto"][number] | Margens["porPedido"][number]

const formatarPercentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 })
const colunasFinanceiras: TableColumn<LinhaDeMargem>[] = [
  { key: "receitaCentavos", header: "Receita líquida de produtos", renderCell: (linha) => formatarReais(linha.receitaCentavos) },
  { key: "custoCentavos", header: "Custo", renderCell: (linha) => formatarReais(linha.custoCentavos) },
  { key: "margemCentavos", header: "Margem", renderCell: (linha) => formatarReais(linha.margemCentavos) },
  { key: "margemPercentual", header: "Margem (%)", renderCell: (linha) => linha.margemPercentual === null ? "—" : `${formatarPercentual.format(linha.margemPercentual)}%` },
]

const colunasPedidos: TableColumn<LinhaDeMargem>[] = [
  { key: "numero", header: "Pedido", renderCell: (linha) => "numero" in linha && <Button label={`#${linha.numero}`} href={`/pedidos/${linha.id}`} variant="ghost" /> },
  { key: "dataEntrega", header: "Entrega", renderCell: (linha) => "dataEntrega" in linha && dataBrasileira(linha.dataEntrega) },
  ...colunasFinanceiras,
]

const colunasProdutos: TableColumn<LinhaDeMargem>[] = [
  { key: "nome", header: "Produto", renderCell: (linha) => "nome" in linha && linha.nome },
  { key: "quantidade", header: "Unidades", renderCell: (linha) => "quantidade" in linha && linha.quantidade.toLocaleString("pt-BR") },
  ...colunasFinanceiras,
]

const TAMANHO_PAGINA = 25

function TabelaDeMargens({ titulo, linhas, colunas }: { titulo: string; linhas: LinhaDeMargem[]; colunas: TableColumn<LinhaDeMargem>[] }) {
  const [pagina, setPagina] = useState(0)
  const total = Math.ceil(linhas.length / TAMANHO_PAGINA)
  return <VStack gap={3}>
    <Heading level={2}>{titulo}</Heading>
    {linhas.length > 0 ? (
      <Table data={linhas.slice(pagina * TAMANHO_PAGINA, (pagina + 1) * TAMANHO_PAGINA)} columns={colunas} idKey="id" />
    ) : <Text color="secondary">Nenhum registro no período.</Text>}
    {total > 1 ? <HStack gap={2} wrap="wrap" vAlign="center">
      <Button label="Anterior" variant="secondary" isDisabled={pagina === 0} onClick={() => setPagina(pagina - 1)} />
      <Text>Página {pagina + 1} de {total}</Text>
      <Button label="Próxima" variant="secondary" isDisabled={pagina + 1 >= total} onClick={() => setPagina(pagina + 1)} />
    </HStack> : null}
  </VStack>
}

function irParaPeriodo(router: ReturnType<typeof useRouter>, de: string, ate: string) {
  router.push(`/financeiro?${new URLSearchParams({ de, ate })}`)
}

export function PainelFinanceiro({
  resumo,
  margens,
  fechamento,
  cmv,
  comprasVsFichas,
  hoje,
}: {
  resumo: Resumo
  margens: Margens
  fechamento: Fechamento
  cmv: ResultadoCmv
  comprasVsFichas: ResultadoComprasVsFichas
  hoje: ISODateString
}) {
  const router = useRouter()
  const [de, setDe] = useState<DataAstryx | undefined>(resumo.periodo.de as DataAstryx)
  const [ate, setAte] = useState<DataAstryx | undefined>(resumo.periodo.ate as DataAstryx)
  const [erro, setErro] = useState("")
  const indicadores = [
    ["Faturamento", formatarReais(resumo.faturamentoCentavos)],
    ["Pedidos", resumo.quantidadePedidos.toLocaleString("pt-BR")],
    ["Ticket médio", formatarReais(resumo.ticketMedioCentavos)],
    ["Recebido", formatarReais(resumo.recebidoCentavos)],
    ["A receber", formatarReais(resumo.aReceberCentavos)],
  ]

  function aplicar() {
    const periodo = esquemaPeriodoFinanceiro.safeParse({ de, ate })
    if (!periodo.success) {
      setErro("Informe datas válidas em ordem cronológica, em um período de até 366 dias.")
      return
    }
    setErro("")
    irParaPeriodo(router, periodo.data.de, periodo.data.ate)
  }

  const atalhos = [
    {
      label: "7 dias",
      de: somarDias(hoje, -6),
      ate: hoje,
    },
    {
      label: "30 dias",
      de: somarDias(hoje, -29),
      ate: hoje,
    },
    {
      label: "Mês atual",
      de: primeiroDiaDoMes(hoje),
      ate: hoje,
    },
  ] as const

  return <Layout
    contentWidth={1120}
    header={<LayoutHeader hasDivider>
      <VStack gap={1}>
        <Heading level={1}>Financeiro</Heading>
        <Text color="secondary">Por data de entrega, sem pendentes nem cancelados. O faturamento inclui a taxa de entrega.</Text>
      </VStack>
    </LayoutHeader>}
    content={<LayoutContent role="main">
      <VStack gap={10}>
        <VStack gap={6}>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <DateInput label="De" value={de} onChange={(valor) => setDe(valor ?? undefined)} presentation="adaptive-bottom-sheet" />
            <DateInput label="Até" value={ate} onChange={(valor) => setAte(valor ?? undefined)} presentation="adaptive-bottom-sheet" />
            <Button label="Aplicar período" variant="primary" onClick={aplicar} />
          </HStack>
          <HStack gap={2} wrap="wrap">
            {atalhos.map((atalho) => (
              <Button
                key={atalho.label}
                label={atalho.label}
                variant="secondary"
                onClick={() => irParaPeriodo(router, atalho.de, atalho.ate)}
              />
            ))}
            <Button
              label="Personalizado"
              variant="secondary"
              onClick={() => setErro("")}
            />
          </HStack>
          {erro ? <Banner title={erro} status="error" collapsible={false} /> : null}
          <HStack gap={2} wrap="wrap">
            {indicadores.map(([nome, valor]) => <Card key={nome}><VStack gap={1}>
              <Text color="secondary">{nome}</Text>
              <Text weight="bold">{valor}</Text>
            </VStack></Card>)}
          </HStack>
        </VStack>
        <FechamentoDoPeriodo fechamento={fechamento} />
        <CmvDoPeriodo cmv={cmv} />
        {cmv.realizado ? <CustoRealizadoDoPeriodo realizado={cmv.realizado} /> : null}
        <ComprasVsFichas dados={comprasVsFichas} />
        <VStack gap={6}>
          <Text color="secondary">Margem pelo custo do pedido (com descontos e taxas). Entrega fica fora da receita de produtos.</Text>
          <TabelaDeMargens titulo="Margem por pedido" linhas={margens.porPedido} colunas={colunasPedidos} />
          <TabelaDeMargens titulo="Margem por produto" linhas={margens.porProduto} colunas={colunasProdutos} />
        </VStack>
      </VStack>
    </LayoutContent>}
  />
}
