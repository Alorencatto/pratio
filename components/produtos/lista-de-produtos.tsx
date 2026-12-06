"use client"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn, useTableSortable, useTableSortableState } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useCallback, useState } from "react"
import { postar } from "@/lib/http/cliente"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { LegendaDeStatus } from "@/components/comuns/legenda-de-status"
import { formatarPercentual } from "@/lib/domain/rotulos"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { SeletorDeCliente, type ClienteSelecionado } from "@/components/comuns/seletor-de-cliente"

interface Produto { id: string; nome: string; categoria: { nome: string } | null; clienteId: string | null; cliente: { id: string; nome: string } | null; precoVendaCentavos: number; custoTotalCentavos: number | null; margemAlvoPercent: number | null; margemRealPercent: number | null; ativo: boolean }
type Linha = Produto & Record<string, unknown>
type SortKey = "nome" | "categoria" | "preco" | "custo" | "margem"

export function ListaDeProdutos({ inicial, podeEditar, podeFiltrarCliente, verCusto, clienteDoFiltro }: { inicial: PaginaComCursor<Produto>; podeEditar: boolean; podeFiltrarCliente: boolean; verCusto: boolean; clienteDoFiltro: ClienteSelecionado | null }) {
  const filtros = useFiltrosDaUrl()
  const [erroDeAcao, setErroDeAcao] = useState(false)
  const [clienteSelecionado, setClienteSelecionado] = useState<ClienteSelecionado | null>(clienteDoFiltro)
  const semCliente = filtros.obter("semCliente") === "true"
  const clienteIdNaUrl = filtros.obter("clienteId")
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const chave = `${filtros.busca.trim()}|${filtros.ativo}|${clienteIdNaUrl ?? ""}|${semCliente}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) q.set("busca", filtros.busca.trim())
    if (clienteIdNaUrl) q.set("clienteId", clienteIdNaUrl)
    if (semCliente) q.set("semCliente", "true")
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/produtos?${q}`
  }, [filtros.busca, filtros.ativo, clienteIdNaUrl, semCliente])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: LIMITE_PADRAO_LISTA, montarUrl })
  const linhas = paginacao.itens as Linha[]
  const filtrando = filtros.busca.trim() !== "" || filtros.ativo !== "true" || Boolean(clienteIdNaUrl) || semCliente
  const duplicar = async (id: string) => {
    try { await postar(`/api/v1/produtos/${id}/duplicar`); paginacao.recarregar() }
    catch { setErroDeAcao(true) }
  }

  const { sortedData: linhasOrdenadas, sortConfig } = useTableSortableState<Linha, SortKey>({
    data: linhas,
    defaultSort: verCusto ? [{ sortKey: "margem", direction: "descending" }] : [],
    comparators: {
      nome: (a, b) => a.nome.localeCompare(b.nome, "pt-BR"),
      categoria: (a, b) => (a.categoria?.nome ?? "").localeCompare(b.categoria?.nome ?? "", "pt-BR"),
      preco: (a, b) => a.precoVendaCentavos - b.precoVendaCentavos,
      custo: (a, b) => (a.custoTotalCentavos ?? 0) - (b.custoTotalCentavos ?? 0),
      margem: (a, b) => (a.margemRealPercent ?? -999) - (b.margemRealPercent ?? -999),
    },
  })
  const sortablePlugin = useTableSortable<Linha, SortKey>(sortConfig)

  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Nome", renderCell: (p) => podeEditar ? <Link href={`/produtos/${p.id}`}>{p.nome}</Link> : p.nome, sortable: true },
    { key: "categoria", header: "Categoria", renderCell: (p) => p.categoria?.nome ?? "—", sortable: true },
    { key: "cliente", header: "Cliente", renderCell: (p) => p.cliente?.nome ?? "—" },
    { key: "preco", header: "Preço", renderCell: (p) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.precoVendaCentavos / 100), sortable: true },
    ...(verCusto ? [
      { key: "custo", header: "Custo", renderCell: (p: Linha) => p.custoTotalCentavos === null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.custoTotalCentavos / 100), sortable: true },
      { key: "margem", header: "Margem real", renderCell: (p: Linha) => { const margem = p.margemRealPercent ?? 0; const variant = margem < 0 ? "error" : margem < (p.margemAlvoPercent ?? 40) / 2 ? "warning" : "success"; return <HStack gap={2} vAlign="center"><StatusDot variant={variant} label={margem < 0 ? "Negativa" : variant === "warning" ? "Atenção" : "OK"} /><Text>{formatarPercentual(margem)}</Text></HStack> }, sortable: true },
    ] : []),
    { key: "situacao", header: "Situação", renderCell: (p) => p.ativo ? "Ativo" : "Inativo" },
    ...(podeEditar ? [{ key: "duplicar", header: "Ações", renderCell: (p: Linha) => <Button label="Duplicar" variant="secondary" size="sm" onClick={() => void duplicar(p.id)} /> }] : []),
  ]

  const formatarDinheiro = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)

  const camposDeFiltro = (
    <>
      <TextInput label="Buscar produto" isLabelHidden placeholder="Buscar pelo nome" startIcon="search" value={filtros.busca} onChange={(v) => filtros.alterar("busca", v)} />
      <Selector label="Situação" value={filtros.ativo} onChange={(v) => filtros.alterar("ativo", v ?? "true")} options={[{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }]} />
      {podeFiltrarCliente ? (
        <VStack gap={2}>
          <SeletorDeCliente
            label="Cliente"
            value={clienteSelecionado}
            onChange={(cliente) => {
              setClienteSelecionado(cliente)
              filtros.definir({ clienteId: cliente?.id ?? null, semCliente: null })
            }}
            placeholder="Busque por nome ou telefone"
            rotuloLimpar="Todos os clientes"
          />
          <Button
            label="Sem cliente"
            variant={semCliente ? "primary" : "secondary"}
            size="sm"
            onClick={() => {
              setClienteSelecionado(null)
              filtros.definir({ clienteId: null, semCliente: semCliente ? null : "true" })
            }}
          />
        </VStack>
      ) : null}
    </>
  )

  const legendaItens = verCusto ? [
    { variant: "success" as const, label: "Margem OK", descricao: "Margem atinge o alvo" },
    { variant: "warning" as const, label: "Atenção", descricao: "Margem abaixo do alvo" },
    { variant: "error" as const, label: "Negativa", descricao: "Margem negativa" },
  ] : []

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={1}>Produtos</Heading>
            {podeEditar ? <Button label="Novo produto" variant="primary" href="/produtos/novo" /> : null}
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {isMobile ? <VStack gap={3}>{camposDeFiltro}</VStack> : <HStack gap={3} wrap="wrap" vAlign="end">{camposDeFiltro}</HStack>}
            {paginacao.erro || erroDeAcao ? <Banner status="error" title="Não foi possível carregar os produtos" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => { setErroDeAcao(false); paginacao.recarregar() }} />} /> : null}
            {paginacao.carregando ? <Text>Atualizando lista…</Text> : null}
            {verCusto && legendaItens.length > 0 && linhas.length > 0 ? <LegendaDeStatus itens={legendaItens} titulo="Legenda de margem" /> : null}
            {linhas.length ? (
              isMobile ? (
                <VStack gap={2}>
                  {linhasOrdenadas.map((p) => (
                    <CartaoDeLista
                      key={p.id}
                      titulo={p.nome}
                      subtitulo={`${p.categoria?.nome ?? "Sem categoria"}${p.cliente ? ` · ${p.cliente.nome}` : ""}`}
                      descricao={verCusto ? `Custo: ${p.custoTotalCentavos === null ? "—" : formatarDinheiro(p.custoTotalCentavos)} · Margem real: ${p.margemRealPercent === null ? "—" : formatarPercentual(p.margemRealPercent)}` : undefined}
                      valor={formatarDinheiro(p.precoVendaCentavos)}
                      status={p.ativo ? undefined : { variant: "neutral", label: "Inativo" }}
                      href={podeEditar ? `/produtos/${p.id}` : undefined}
                      acoes={podeEditar ? [{ id: "duplicar", label: "Duplicar", onClick: () => void duplicar(p.id) }] : undefined}
                    />
                  ))}
                </VStack>
              ) : (
                <Table data={linhasOrdenadas} columns={colunas} idKey="id" hasHover plugins={{ sortable: sortablePlugin }} />
              )
            ) : paginacao.carregando ? null : filtrando ? (
              <EmptyState
                title={clienteSelecionado ? "Nenhum produto para este cliente" : semCliente ? "Nenhum produto sem cliente" : "Nenhum produto encontrado"}
                description={clienteSelecionado ? `Não há produtos vinculados a ${clienteSelecionado.nome} com os filtros atuais.` : "Tente outra busca ou limpe os filtros."}
                actions={<Button label="Limpar filtros" variant="secondary" onClick={() => { setClienteSelecionado(null); filtros.limpar(["busca", "ativo", "clienteId", "semCliente"]) }} />}
              />
            ) : (
              <EmptyState title="Nenhum produto cadastrado" description="Cadastre um produto para simular o preço de venda." actions={podeEditar ? <Button label="Cadastrar produto" variant="primary" href="/produtos/novo" /> : undefined} />
            )}
            <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de produtos" totalItens={paginacao.total} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
