"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useCallback } from "react"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import type { ItemDeEstoque } from "./seletor-de-item-de-estoque"

export type TipoEstoqueLista = "INSUMOS" | "PRODUTOS"

type Linha = ItemDeEstoque & Record<string, unknown>

const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })

function situacaoDoItem(item: ItemDeEstoque) {
  if (item.controlado === false) return { label: "Sem controle", variant: "neutral" as const }
  if (item.abaixoDoMinimo) return { label: "Abaixo do mínimo", variant: "warning" as const }
  return { label: "OK", variant: "success" as const }
}

/** Lista pesquisável de saldos: entrada do painel de estoque (RF-801/805). */
export function ListaDeSaldos({
  tipo,
  inicial,
  aoGerenciar,
  aoMudarTipo,
}: {
  tipo: TipoEstoqueLista
  inicial: PaginaComCursor<ItemDeEstoque>
  aoGerenciar: (item: ItemDeEstoque) => void
  aoMudarTipo: (tipo: TipoEstoqueLista) => void
}) {
  const filtros = useFiltrosDaUrl()
  const situacao = filtros.obter("situacao") === "abaixo" ? "abaixo" : "todos"
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const produto = tipo === "PRODUTOS"
  const rotaBase = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"
  const chave = `${tipo}|${filtros.busca.trim()}|${situacao}`

  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ limite: String(limite), situacao })
    if (filtros.busca.trim()) q.set("busca", filtros.busca.trim())
    if (cursor) q.set("cursor", cursor)
    return `${rotaBase}?${q}`
  }, [filtros.busca, rotaBase, situacao])

  const paginacao = usePaginacaoPorCursor({
    inicial,
    filtrosChave: chave,
    limite: LIMITE_PADRAO_LISTA,
    montarUrl,
  })

  const linhas = paginacao.itens
  const filtrando = filtros.busca.trim() !== "" || situacao !== "todos"

  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Nome" },
    {
      key: "saldo",
      header: "Saldo",
      renderCell: (item) => `${formatar(item.saldo)} ${item.unidadeBase.toLowerCase()}`,
    },
    {
      key: "minimo",
      header: "Mínimo",
      renderCell: (item) => `${formatar(item.minimo)} ${item.unidadeBase.toLowerCase()}`,
    },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (item) => {
        const situacao = situacaoDoItem(item)
        return (
          <HStack gap={2} vAlign="center">
            <StatusDot variant={situacao.variant} label={situacao.label} />
            <Text>{situacao.label}</Text>
          </HStack>
        )
      },
    },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (item) => (
        <Button label="Gerenciar" variant="secondary" size="sm" onClick={() => aoGerenciar(item)} />
      ),
    },
  ]

  return (
    <VStack gap={5}>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SegmentedControl
          value={tipo}
          onChange={(valor) => aoMudarTipo(valor as TipoEstoqueLista)}
          label="Tipo de estoque"
        >
          <SegmentedControlItem value="INSUMOS" label="Insumos" />
          <SegmentedControlItem value="PRODUTOS" label="Produtos prontos" />
        </SegmentedControl>
        <TextInput
          label={produto ? "Buscar produto" : "Buscar insumo"}
          isLabelHidden
          placeholder={produto ? "Buscar pelo nome do produto" : "Buscar pelo nome do insumo"}
          startIcon="search"
          value={filtros.busca}
          onChange={(valor) => filtros.alterar("busca", valor)}
        />
        <Selector
          label="Situação"
          value={situacao}
          onChange={(valor) => filtros.alterar("situacao", valor === "abaixo" ? "abaixo" : null)}
          options={[
            { value: "todos", label: "Todos" },
            { value: "abaixo", label: "Abaixo do mínimo" },
          ]}
        />
      </HStack>

      {paginacao.erro ? (
        <Banner
          status="error"
          title="Não foi possível carregar o estoque"
          description="Verifique a conexão e tente novamente."
          collapsible={false}
          endContent={
            <Button label="Tentar de novo" variant="secondary" onClick={() => paginacao.recarregar()} />
          }
        />
      ) : null}
      {paginacao.carregando ? <Text>Atualizando lista…</Text> : null}

      {linhas.length > 0 ? (
        isMobile ? (
          <VStack gap={2}>
            {linhas.map((item) => {
              const situacao = situacaoDoItem(item)
              return (
                <CartaoDeLista
                  key={item.id}
                  titulo={item.nome}
                  subtitulo={`Saldo ${formatar(item.saldo)} ${item.unidadeBase.toLowerCase()} · mínimo ${formatar(item.minimo)}`}
                  status={situacao.variant === "success" ? undefined : situacao}
                  acoes={[{ id: "gerenciar", label: "Gerenciar", onClick: () => aoGerenciar(item) }]}
                />
              )
            })}
          </VStack>
        ) : (
          <Table
            data={linhas as Linha[]}
            columns={colunas}
            idKey="id"
            hasHover
            emptyState={<Text>Carregando…</Text>}
          />
        )
      ) : paginacao.carregando ? null : filtrando ? (
        <EmptyState
          title={produto ? "Nenhum produto encontrado" : "Nenhum insumo encontrado"}
          description="Tente outra busca ou limpe os filtros."
          actions={
            <Button
              label="Limpar filtros"
              variant="secondary"
              onClick={() => filtros.limpar(["busca", "situacao"])}
            />
          }
        />
      ) : (
        <EmptyState
          title={produto ? "Nenhum produto ativo" : "Nenhum insumo ativo"}
          description={
            produto
              ? "Cadastre produtos para controlar o estoque pronto."
              : "Cadastre insumos para controlar o saldo da despensa."
          }
        />
      )}

      <PaginacaoDeLista
        paginaAtual={paginacao.paginaAtual}
        temAnterior={paginacao.temAnterior}
        temProxima={paginacao.temProxima}
        aoMudarPagina={paginacao.irParaPagina}
        desabilitada={paginacao.carregando}
        rotulo={produto ? "Páginas de produtos" : "Páginas de insumos"}
      />
    </VStack>
  )
}
