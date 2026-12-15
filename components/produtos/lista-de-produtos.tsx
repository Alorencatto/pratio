"use client"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Grid } from "@astryxdesign/core/Grid"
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
import { SeletorDeCliente, type ClienteSelecionado } from "@/components/comuns/seletor-de-cliente"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { LegendaDeStatus } from "@/components/comuns/legenda-de-status"
import { formatarPercentual } from "@/lib/domain/rotulos"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"

interface Produto {
  id: string
  nome: string
  categoria: { nome: string } | null
  clienteId: string | null
  cliente: { id: string; nome: string } | null
  precoVendaCentavos: number
  custoTotalCentavos: number | null
  margemAlvoPercent: number | null
  /** Margem planejada (ficha × preço). */
  margemRealPercent: number | null
  /** Margem realizada na produção (30 dias). */
  margemRealizadaPercent: number | null
  usouCustoCadastro?: boolean
  causasDesvio?: string[]
  ativo: boolean
}
type Linha = Produto & Record<string, unknown>
type SortKey = "nome" | "categoria" | "cliente" | "preco" | "custo" | "margem" | "realizada"

export function ListaDeProdutos({
  inicial,
  podeEditar,
  verCusto,
  podeFiltrarCliente,
}: {
  inicial: PaginaComCursor<Produto>
  podeEditar: boolean
  verCusto: boolean
  podeFiltrarCliente: boolean
}) {
  const filtros = useFiltrosDaUrl()
  const [erroDeAcao, setErroDeAcao] = useState(false)
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const clienteIdFiltro = filtros.obter("clienteId")
  const semCliente = filtros.obter("semCliente") === "true"
  const [clienteFiltro, setClienteFiltro] = useState<ClienteSelecionado | null>(
    clienteIdFiltro ? { id: clienteIdFiltro, nome: filtros.obter("clienteNome") ?? "Cliente" } : null,
  )
  const chave = `${filtros.busca.trim()}|${filtros.ativo}|${clienteIdFiltro ?? ""}|${semCliente}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) q.set("busca", filtros.busca.trim())
    if (clienteIdFiltro) q.set("clienteId", clienteIdFiltro)
    if (semCliente) q.set("semCliente", "true")
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/produtos?${q}`
  }, [filtros.busca, filtros.ativo, clienteIdFiltro, semCliente])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: LIMITE_PADRAO_LISTA, montarUrl })
  const linhas = paginacao.itens as Linha[]
  const filtrando = filtros.busca.trim() !== "" || filtros.ativo !== "true" || Boolean(clienteIdFiltro) || semCliente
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
      cliente: (a, b) => (a.cliente?.nome ?? "").localeCompare(b.cliente?.nome ?? "", "pt-BR"),
      preco: (a, b) => a.precoVendaCentavos - b.precoVendaCentavos,
      custo: (a, b) => (a.custoTotalCentavos ?? 0) - (b.custoTotalCentavos ?? 0),
      margem: (a, b) => (a.margemRealPercent ?? -999) - (b.margemRealPercent ?? -999),
      realizada: (a, b) => (a.margemRealizadaPercent ?? -999) - (b.margemRealizadaPercent ?? -999),
    },
  })
  const sortablePlugin = useTableSortable<Linha, SortKey>(sortConfig)

  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Nome", renderCell: (p) => podeEditar ? <Link href={`/produtos/${p.id}`}>{p.nome}</Link> : p.nome, sortable: true },
    { key: "cliente", header: "Cliente", renderCell: (p) => p.cliente?.nome ?? "—", sortable: true },
    { key: "categoria", header: "Categoria", renderCell: (p) => p.categoria?.nome ?? "—", sortable: true },
    { key: "preco", header: "Preço", renderCell: (p) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.precoVendaCentavos / 100), sortable: true },
    ...(verCusto ? [
      { key: "custo", header: "Custo", renderCell: (p: Linha) => p.custoTotalCentavos === null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.custoTotalCentavos / 100), sortable: true },
      { key: "margem", header: "Margem planejada", renderCell: (p: Linha) => { const margem = p.margemRealPercent ?? 0; const variant = margem < 0 ? "error" : margem < (p.margemAlvoPercent ?? 40) / 2 ? "warning" : "success"; return <HStack gap={2} vAlign="center"><StatusDot variant={variant} label={margem < 0 ? "Negativa" : variant === "warning" ? "Atenção" : "OK"} /><Text>{formatarPercentual(margem)}</Text></HStack> }, sortable: true },
      { key: "realizada", header: "Margem realizada", renderCell: (p: Linha) => {
        if (p.margemRealizadaPercent === null || p.margemRealizadaPercent === undefined) return <Text color="secondary">—</Text>
        const margem = p.margemRealizadaPercent
        const variant = margem < 0 ? "error" : margem < (p.margemAlvoPercent ?? 40) / 2 ? "warning" : "success"
        return (
          <HStack gap={2} vAlign="center">
            <StatusDot variant={variant} label={margem < 0 ? "Negativa" : variant === "warning" ? "Atenção" : "OK"} />
            <Text>{formatarPercentual(margem)}{p.usouCustoCadastro ? " *" : ""}</Text>
          </HStack>
        )
      }, sortable: true },
    ] : []),
    { key: "situacao", header: "Situação", renderCell: (p) => p.ativo ? "Ativo" : "Inativo" },
    ...(podeEditar ? [{ key: "duplicar", header: "Ações", renderCell: (p: Linha) => <Button label="Duplicar" variant="secondary" size="sm" onClick={() => void duplicar(p.id)} /> }] : []),
  ]

  const formatarDinheiro = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)

  const legendaItens = verCusto ? [
    { variant: "success" as const, label: "Margem OK", descricao: "Margem atinge o alvo" },
    { variant: "warning" as const, label: "Atenção", descricao: "Margem abaixo do alvo" },
    { variant: "error" as const, label: "Negativa", descricao: "Margem negativa" },
  ] : []

  function limparFiltros() {
    setClienteFiltro(null)
    filtros.limpar(["busca", "ativo", "clienteId", "clienteNome", "semCliente"])
  }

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
            <Grid columns={{ minWidth: 200 }} gap={3}>
              <TextInput label="Buscar produto" placeholder="Nome do produto" startIcon="search" value={filtros.busca} onChange={(v) => filtros.alterar("busca", v)} />
              <Selector label="Situação" value={filtros.ativo} onChange={(v) => filtros.alterar("ativo", v ?? "true")} options={[{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }]} />
              {podeFiltrarCliente ? (
                <VStack gap={1}>
                  <SeletorDeCliente
                    label="Cliente"
                    permitirSemCliente
                    value={clienteFiltro}
                    semCliente={semCliente}
                    onChange={(cliente) => {
                      setClienteFiltro(cliente)
                      filtros.definir({
                        clienteId: cliente?.id ?? null,
                        clienteNome: cliente?.nome ?? null,
                        semCliente: null,
                      })
                    }}
                    onSemCliente={(ativo) => {
                      setClienteFiltro(null)
                      filtros.definir({
                        clienteId: null,
                        clienteNome: null,
                        semCliente: ativo ? "true" : null,
                      })
                    }}
                  />
                </VStack>
              ) : null}
            </Grid>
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
                      subtitulo={[p.cliente?.nome, p.categoria?.nome].filter(Boolean).join(" · ") || undefined}
                      descricao={verCusto ? `Custo: ${p.custoTotalCentavos === null ? "—" : formatarDinheiro(p.custoTotalCentavos)} · Planejada: ${p.margemRealPercent === null ? "—" : formatarPercentual(p.margemRealPercent)} · Realizada: ${p.margemRealizadaPercent === null || p.margemRealizadaPercent === undefined ? "—" : formatarPercentual(p.margemRealizadaPercent)}` : undefined}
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
                title={clienteIdFiltro || semCliente ? "Nenhum produto para este cliente" : "Nenhum produto encontrado"}
                description="Tente outra busca ou limpe os filtros."
                actions={<Button label="Limpar filtros" variant="secondary" onClick={limparFiltros} />}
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
