"use client"

import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useCallback } from "react"

import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import type { FornecedorParaLista } from "@/lib/domain/fornecedores"

type Linha = FornecedorParaLista & Record<string, unknown>

export function ListaDeFornecedores({ inicial }: { inicial: PaginaComCursor<FornecedorParaLista> }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const filtros = useFiltrosDaUrl()
  const chave = `${filtros.busca.trim()}|${filtros.ativo}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const parametros = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) parametros.set("busca", filtros.busca.trim())
    if (cursor) parametros.set("cursor", cursor)
    return `/api/v1/fornecedores?${parametros}`
  }, [filtros.ativo, filtros.busca])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: LIMITE_PADRAO_LISTA, montarUrl })
  const itens = paginacao.itens
  const filtrando = filtros.busca.trim() !== "" || filtros.ativo !== "true"

  const colunas: TableColumn<Linha>[] = [
    {
      key: "nome",
      header: "Fornecedor",
      renderCell: (fornecedor) => (
        <Link href={`/fornecedores/${fornecedor.id}/editar`} weight="semibold">
          {fornecedor.nome}
        </Link>
      ),
    },
    { key: "telefone", header: "Telefone", renderCell: (fornecedor) => fornecedor.telefone || "—" },
    { key: "observacoes", header: "Observações", renderCell: (fornecedor) => fornecedor.observacoes || "—" },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (fornecedor) => <StatusDot variant={fornecedor.ativo ? "success" : "neutral"} label={fornecedor.ativo ? "Ativo" : "Inativo"} />,
    },
    {
      key: "abrir",
      header: "Ações",
      renderCell: (fornecedor) => (
        <Button label="Abrir" variant="secondary" size="sm" href={`/fornecedores/${fornecedor.id}/editar`} />
      ),
    },
  ]

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={1}>Fornecedores</Heading>
            <Button label="Novo fornecedor" variant="primary" href="/fornecedores/novo" />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <HStack gap={3} wrap="wrap" vAlign="end">
              <TextInput
                label="Buscar fornecedor"
                isLabelHidden
                placeholder="Buscar pelo nome"
                startIcon="search"
                type="search"
                value={filtros.busca}
                onChange={(busca) => filtros.alterar("busca", busca)}
              />
              <Selector
                label="Situação"
                value={filtros.ativo}
                onChange={(valor) => filtros.alterar("ativo", valor ?? "true")}
                options={[
                  { value: "true", label: "Ativos" },
                  { value: "false", label: "Inativos" },
                  { value: "todos", label: "Todos" },
                ]}
              />
            </HStack>

            {paginacao.erro ? (
              <Banner
                status="error"
                title="Não foi possível carregar os fornecedores"
                description="Verifique sua conexão e tente novamente."
                collapsible={false}
                endContent={<Button label="Tentar de novo" variant="secondary" size="sm" onClick={paginacao.recarregar} />}
              />
            ) : null}

            {paginacao.carregando ? <Text color="secondary">Atualizando lista…</Text> : null}

            {paginacao.erro ? null : itens.length === 0 ? (
              paginacao.carregando ? null : (
                <EmptyState
                  title={filtrando ? "Nenhum fornecedor encontrado" : "Nenhum fornecedor cadastrado"}
                  description={filtrando ? "Tente outra busca ou altere o filtro de situação." : "Cadastre fornecedores para vincular aos seus insumos."}
                  actions={filtrando ? <Button label="Limpar filtros" variant="secondary" onClick={() => filtros.limpar(["busca", "ativo"])} /> : <Button label="Cadastrar fornecedor" variant="primary" href="/fornecedores/novo" />}
                />
              )
            ) : celular ? (
              <VStack gap={3}>
                {itens.map((fornecedor) => (
                  <CartaoDeLista key={fornecedor.id} titulo={fornecedor.nome}
                    href={`/fornecedores/${fornecedor.id}/editar`}
                    subtitulo={fornecedor.telefone || "Telefone não informado"}
                    descricao={fornecedor.observacoes || undefined}
                    status={{ variant: fornecedor.ativo ? "success" : "neutral", label: fornecedor.ativo ? "Ativo" : "Inativo" }} />
                ))}
              </VStack>
            ) : (
              <Table data={itens as Linha[]} columns={colunas} idKey="id" hasHover />
            )}

            <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de fornecedores" totalItens={paginacao.itens.length} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
