"use client"

import { useCallback } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { formatarTelefoneBR } from "@/lib/domain/telefone"

import { formatarEnderecoResumo, type EnderecoFormatavel } from "@/lib/domain/cliente"
import { ROTULO_ORIGEM_CLIENTE } from "@/lib/domain/rotulos"
import type { OrigemCliente } from "@/lib/generated/prisma/enums"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"

export interface ClienteListaItem {
  id: string
  nome: string
  telefone: string
  email: string | null
  origem: OrigemCliente
  tags: string[]
  ativo: boolean
  aceitaMarketing: boolean
  consentimentoLgpdEm: string | Date | null
  enderecoPadrao: (EnderecoFormatavel & { id: string; apelido: string | null; padrao: boolean }) | null
  totalPedidos: number
}

type Linha = ClienteListaItem & Record<string, unknown>

export function ListaDeClientes({
  itensIniciais,
  proximoCursorInicial,
}: {
  itensIniciais: ClienteListaItem[]
  proximoCursorInicial: string | null
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const filtros = useFiltrosDaUrl()
  const origem = filtros.obter("origem")
  const chave = `${filtros.busca.trim()}|${filtros.ativo}|${origem ?? ""}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) q.set("busca", filtros.busca.trim())
    if (origem) q.set("origem", origem)
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/clientes?${q}`
  }, [filtros.busca, filtros.ativo, origem])
  const paginacao = usePaginacaoPorCursor({ inicial: { itens: itensIniciais, proximoCursor: proximoCursorInicial }, filtrosChave: chave, limite: 50, montarUrl })
  const linhas = paginacao.itens
  const filtrando = filtros.busca.trim() !== "" || filtros.ativo !== "true" || origem !== null

  const colunas: TableColumn<Linha>[] = [
    {
      key: "nome",
      header: "Cliente",
      renderCell: (c) => <Link href={`/clientes/${c.id}`}>{c.nome}</Link>,
    },
    { key: "telefone", header: "Telefone", renderCell: (c) => formatarTelefoneBR(c.telefone) },
    {
      key: "endereco",
      header: "Endereço padrão",
      renderCell: (c) => (
        <Text maxLines={1} hasTruncateTooltip>
          {c.enderecoPadrao ? formatarEnderecoResumo(c.enderecoPadrao) : "—"}
        </Text>
      ),
    },
    {
      key: "origem",
      header: "Origem",
      renderCell: (c) => ROTULO_ORIGEM_CLIENTE[c.origem],
    },
    {
      key: "pedidos",
      header: "Pedidos",
      renderCell: (c) => String(c.totalPedidos),
    },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (c) => (
        <StatusDot
          variant={c.ativo ? "success" : "neutral"}
          label={c.ativo ? "Ativo" : "Inativo"}
        />
      ),
    },
  ]

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={1}>Clientes</Heading>
            <Button label="Novo cliente" variant="primary" href="/clientes/novo" />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <HStack gap={3} wrap="wrap" vAlign="end">
              <TextInput
                label="Buscar cliente"
                isLabelHidden
                placeholder="Nome ou telefone"
                startIcon="search"
                type="search"
                value={filtros.busca}
                onChange={(v) => filtros.alterar("busca", v)}
              />
              <Selector
                label="Situação"
                value={filtros.ativo}
                onChange={(v) => filtros.alterar("ativo", v ?? "true")}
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
                title="Não foi possível carregar os clientes"
                description="Verifique sua conexão e tente novamente."
                collapsible={false}
                endContent={
                  <Button
                    label="Tentar de novo"
                    variant="secondary"
                    onClick={paginacao.recarregar}
                  />
                }
              />
            ) : null}

            {paginacao.carregando ? <Text color="secondary">Atualizando lista…</Text> : null}

            {linhas.length === 0 ? (
              paginacao.carregando ? null : <EmptyState
                title={filtrando ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
                description={filtrando ? "Tente outra busca ou limpe os filtros." : "Cadastre um cliente manualmente ou receba pedidos pela vitrine pública."}
                actions={filtrando ? <Button label="Limpar filtros" variant="secondary" onClick={() => filtros.limpar(["busca", "ativo", "origem"])} /> : <Button label="Cadastrar cliente" variant="primary" href="/clientes/novo" />}
              />
            ) : celular ? (
              <List hasDividers>
                {linhas.map((c) => (
                  <ListItem
                    key={c.id}
                    href={`/clientes/${c.id}`}
                    label={c.nome}
                    description={[
                      c.telefone,
                      `${c.totalPedidos} pedido${c.totalPedidos === 1 ? "" : "s"}`,
                      ROTULO_ORIGEM_CLIENTE[c.origem],
                      c.enderecoPadrao ? formatarEnderecoResumo(c.enderecoPadrao) : undefined,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    endContent={
                      <StatusDot
                        variant={c.ativo ? "success" : "neutral"}
                        label={c.ativo ? "Ativo" : "Inativo"}
                      />
                    }
                  />
                ))}
              </List>
            ) : (
              <Table data={linhas as Linha[]} columns={colunas} idKey="id" hasHover textOverflow="truncate" />
            )}

            <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de clientes" totalItens={paginacao.itens.length} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
