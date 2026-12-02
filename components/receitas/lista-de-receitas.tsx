"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState } from "react"
import { consultar, postar } from "@/lib/http/cliente"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"

interface Linha { id: string; nome: string; rendimentoQtde: number; rendimentoUnidade: string; quantidadeItens: number; custoPorRendimentoCentavos: number | null; ativo: boolean }
interface Pagina { itens: Linha[]; proximoCursor: string | null }
type LinhaTabela = Linha & Record<string, unknown>
interface Props { inicial: Pagina; podeEditar: boolean; verCusto: boolean }

export function ListaDeReceitas({ inicial, podeEditar, verCusto }: Props) {
  const [linhas, setLinhas] = useState(inicial.itens)
  const [busca, setBusca] = useState("")
  const [ativo, setAtivo] = useState("true")
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const primeira = useRef(true)
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    const timer = setTimeout(async () => {
      try {
        const q = new URLSearchParams({ ativo, limite: "50" })
        if (busca.trim()) q.set("busca", busca.trim())
        const pagina = await consultar<Pagina>(`/api/v1/receitas?${q}`)
        setLinhas(pagina.itens); setErro(false)
      } catch { setErro(true) }
    }, 300)
    return () => clearTimeout(timer)
  }, [busca, ativo, tentativa])
  const colunas: TableColumn<LinhaTabela>[] = [
    { key: "nome", header: "Nome", renderCell: (item) => podeEditar ? <Link href={`/receitas/${item.id}`}>{item.nome}</Link> : item.nome },
    { key: "rendimento", header: "Rendimento", renderCell: (item) => `${item.rendimentoQtde} ${item.rendimentoUnidade.toLowerCase()}` },
    { key: "itens", header: "Itens", renderCell: (item) => item.quantidadeItens },
    ...(verCusto ? [{ key: "custo", header: "Custo por rendimento", renderCell: (item: LinhaTabela) => item.custoPorRendimentoCentavos === null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.custoPorRendimentoCentavos / 100) }] : []),
    { key: "situacao", header: "Situação", renderCell: (item) => item.ativo ? "Ativa" : "Inativa" },
    ...(podeEditar ? [{ key: "duplicar", header: "Ações", renderCell: (item: LinhaTabela) => <Button label="Duplicar" variant="secondary" size="sm" onClick={async () => { try { await postar(`/api/v1/receitas/${item.id}/duplicar`); setTentativa((v) => v + 1) } catch { setErro(true) } }} /> }] : []),
  ]
  const formatarDinheiro = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)

  return <Layout contentWidth={1120} header={<LayoutHeader hasDivider><HStack gap={3} vAlign="center"><Heading level={1}>Receitas</Heading><HStack gap={2} hAlign="end">{podeEditar ? <Button label="Nova receita" variant="primary" href="/receitas/nova" /> : null}</HStack></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    <HStack gap={3} wrap="wrap" vAlign="end"><TextInput label="Buscar receita" isLabelHidden placeholder="Buscar pelo nome" startIcon="search" value={busca} onChange={setBusca} /><Selector label="Situação" value={ativo} onChange={(v) => setAtivo(v ?? "true")} options={[{ value: "true", label: "Ativas" }, { value: "false", label: "Inativas" }, { value: "todos", label: "Todas" }]} /></HStack>
    {erro ? <Banner status="error" title="Não foi possível carregar as receitas" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => setTentativa((v) => v + 1)} />} /> : null}
    {linhas.length > 0 ? (
      isMobile ? (
        <VStack gap={2}>
          {linhas.map((r) => (
            <CartaoDeLista
              key={r.id}
              titulo={r.nome}
              subtitulo={`Rende ${r.rendimentoQtde} ${r.rendimentoUnidade.toLowerCase()} · ${r.quantidadeItens} ${r.quantidadeItens === 1 ? "item" : "itens"}`}
              descricao={verCusto && r.custoPorRendimentoCentavos ? `Custo: ${formatarDinheiro(r.custoPorRendimentoCentavos)} por ${r.rendimentoUnidade.toLowerCase()}` : undefined}
              status={r.ativo ? undefined : { variant: "neutral", label: "Inativa" }}
              href={podeEditar ? `/receitas/${r.id}` : undefined}
              acoes={podeEditar ? [{ id: "duplicar", label: "Duplicar", onClick: async () => { try { await postar(`/api/v1/receitas/${r.id}/duplicar`); setTentativa((v) => v + 1) } catch { setErro(true) } } }] : undefined}
            />
          ))}
        </VStack>
      ) : (
        <Table data={linhas as LinhaTabela[]} columns={colunas} idKey="id" hasHover emptyState={<Text>Carregando…</Text>} />
      )
    ) : (
      <EmptyState title="Nenhuma receita cadastrada" description="Adicione receitas para compor seus produtos e calcular custos." actions={podeEditar ? <Button label="Cadastrar receita" variant="primary" href="/receitas/nova" /> : undefined} />
    )}
  </VStack></LayoutContent>} />
}
