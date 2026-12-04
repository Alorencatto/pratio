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
import { useCallback, useState } from "react"
import { postar } from "@/lib/http/cliente"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

interface Linha { id: string; nome: string; rendimentoQtde: number; rendimentoUnidade: string; quantidadeItens: number; custoPorRendimentoCentavos: number | null; ativo: boolean }

type LinhaTabela = Linha & Record<string, unknown>
interface Props { inicial: PaginaComCursor<Linha>; podeEditar: boolean; verCusto: boolean }

export function ListaDeReceitas({ inicial, podeEditar, verCusto }: Props) {
  const filtros = useFiltrosDaUrl()
  const [erroDeAcao, setErroDeAcao] = useState(false)
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const chave = `${filtros.busca.trim()}|${filtros.ativo}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) q.set("busca", filtros.busca.trim())
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/receitas?${q}`
  }, [filtros.busca, filtros.ativo])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: LIMITE_PADRAO_LISTA, montarUrl })
  const linhas = paginacao.itens
  const filtrando = filtros.busca.trim() !== "" || filtros.ativo !== "true"
  const duplicar = async (id: string) => {
    try { await postar(`/api/v1/receitas/${id}/duplicar`); paginacao.recarregar() }
    catch { setErroDeAcao(true) }
  }
  const colunas: TableColumn<LinhaTabela>[] = [
    { key: "nome", header: "Nome", renderCell: (item) => podeEditar ? <Link href={`/receitas/${item.id}`}>{item.nome}</Link> : item.nome },
    { key: "rendimento", header: "Rendimento", renderCell: (item) => `${item.rendimentoQtde} ${item.rendimentoUnidade.toLowerCase()}` },
    { key: "itens", header: "Itens", renderCell: (item) => item.quantidadeItens },
    ...(verCusto ? [{ key: "custo", header: "Custo por rendimento", renderCell: (item: LinhaTabela) => item.custoPorRendimentoCentavos === null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.custoPorRendimentoCentavos / 100) }] : []),
    { key: "situacao", header: "Situação", renderCell: (item) => item.ativo ? "Ativa" : "Inativa" },
    ...(podeEditar ? [{ key: "duplicar", header: "Ações", renderCell: (item: LinhaTabela) => <Button label="Duplicar" variant="secondary" size="sm" onClick={() => void duplicar(item.id)} /> }] : []),
  ]
  const formatarDinheiro = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)

  return <Layout contentWidth={1120} header={<LayoutHeader hasDivider><HStack gap={3} vAlign="center"><Heading level={1}>Receitas</Heading><HStack gap={2} hAlign="end">{podeEditar ? <Button label="Nova receita" variant="primary" href="/receitas/nova" /> : null}</HStack></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    <HStack gap={3} wrap="wrap" vAlign="end"><TextInput label="Buscar receita" isLabelHidden placeholder="Buscar pelo nome" startIcon="search" value={filtros.busca} onChange={(v) => filtros.alterar("busca", v)} /><Selector label="Situação" value={filtros.ativo} onChange={(v) => filtros.alterar("ativo", v ?? "true")} options={[{ value: "true", label: "Ativas" }, { value: "false", label: "Inativas" }, { value: "todos", label: "Todas" }]} /></HStack>
    {paginacao.erro || erroDeAcao ? <Banner status="error" title="Não foi possível carregar as receitas" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => { setErroDeAcao(false); paginacao.recarregar() }} />} /> : null}
    {paginacao.carregando ? <Text>Atualizando lista…</Text> : null}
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
              acoes={podeEditar ? [{ id: "duplicar", label: "Duplicar", onClick: () => void duplicar(r.id) }] : undefined}
            />
          ))}
        </VStack>
      ) : (
        <Table data={linhas as LinhaTabela[]} columns={colunas} idKey="id" hasHover emptyState={<Text>Carregando…</Text>} />
      )
    ) : paginacao.carregando ? null : filtrando ? (
      <EmptyState title="Nenhuma receita encontrada" description="Tente outra busca ou limpe os filtros." actions={<Button label="Limpar filtros" variant="secondary" onClick={() => filtros.limpar(["busca", "ativo"])} />} />
    ) : (
      <EmptyState title="Nenhuma receita cadastrada" description="Adicione receitas para compor seus produtos e calcular custos." actions={podeEditar ? <Button label="Cadastrar receita" variant="primary" href="/receitas/nova" /> : undefined} />
    )}
    <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de receitas" />
  </VStack></LayoutContent>} />
}
