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

import { ImportarCsv } from "./importar-csv"

import { consultar } from "@/lib/http/cliente"
import type { ItemDeInsumo } from "@/lib/services/insumos"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"

import { formatarQuantidade, formatarReais, ROTULO_UNIDADE_BASE, textoDoCusto } from "./formatacao"

/** A tabela genérica exige linhas com índice de string; o item tipado continua sendo a fonte. */
type LinhaDaTabela = ItemDeInsumo & Record<string, unknown>

export interface PaginaDeInsumos {
  itens: ItemDeInsumo[]
  proximoCursor: string | null
}

interface Filtros {
  busca: string
  categoriaId: string | null
  ativo: "true" | "false" | "todos"
}

interface Props {
  inicial: PaginaDeInsumos
  categorias: { id: string; nome: string }[]
  podeEditar: boolean
  verCusto: boolean
}

const LIMITE_DA_PAGINA = 50

function urlDaListagem(filtros: Filtros, cursor: string | null): string {
  const p = new URLSearchParams({ ativo: filtros.ativo, limite: String(LIMITE_DA_PAGINA) })
  if (filtros.busca.trim()) p.set("busca", filtros.busca.trim())
  if (filtros.categoriaId) p.set("categoriaId", filtros.categoriaId)
  if (cursor) p.set("cursor", cursor)
  return `/api/v1/insumos?${p.toString()}`
}

/** RF-101 e RF-104: lista de insumos com busca, categoria e situação. Filtros e paginação passam pela API. */
export function ListaDeInsumos({ inicial, categorias, podeEditar, verCusto }: Props) {
  const [filtros, setFiltros] = useState<Filtros>({ busca: "", categoriaId: null, ativo: "true" })
  const [itens, setItens] = useState<ItemDeInsumo[]>(inicial.itens)
  const [cursor, setCursor] = useState<string | null>(inicial.proximoCursor)
  const [estado, setEstado] = useState<"ocioso" | "carregando" | "erro">("ocioso")
  const [carregandoMais, setCarregandoMais] = useState(false)
  const _isMobile = useMediaQuery("(max-width: 768px)", false)
  const [tentativa, setTentativa] = useState(0)
  const [importando, setImportando] = useState(false)
  const primeiraVez = useRef(true)

  // Busca com espera (300 ms) para não consultar a cada tecla. A primeira página já veio do servidor.
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false
      return
    }
    const espera = setTimeout(async () => {
      setEstado("carregando")
      try {
        const pagina = await consultar<PaginaDeInsumos>(urlDaListagem(filtros, null))
        setItens(pagina.itens)
        setCursor(pagina.proximoCursor)
        setEstado("ocioso")
      } catch {
        setEstado("erro")
      }
    }, 300)
    return () => clearTimeout(espera)
  }, [filtros, tentativa])

  async function carregarMais() {
    if (!cursor) return
    setCarregandoMais(true)
    try {
      const pagina = await consultar<PaginaDeInsumos>(urlDaListagem(filtros, cursor))
      setItens((atuais) => [...atuais, ...pagina.itens])
      setCursor(pagina.proximoCursor)
    } catch {
      setEstado("erro")
    } finally {
      setCarregandoMais(false)
    }
  }

  const filtrando = filtros.busca.trim() !== "" || filtros.categoriaId !== null || filtros.ativo !== "true"

  const colunas: TableColumn<LinhaDaTabela>[] = [
    {
      key: "nome",
      header: "Insumo",
      renderCell: (item) =>
        podeEditar ? <Link href={`/insumos/${item.id}`}>{item.nome}</Link> : <Text>{item.nome}</Text>,
    },
    { key: "categoria", header: "Categoria", renderCell: (item) => item.categoria?.nome ?? "—" },
    {
      key: "embalagem",
      header: "Embalagem",
      renderCell: (item) => `${formatarQuantidade(item.embalagemQtde)} ${ROTULO_UNIDADE_BASE[item.unidadeBase]}`,
    },
    ...(verCusto
      ? [
          {
            key: "preco",
            header: "Preço da embalagem",
            renderCell: (item: LinhaDaTabela) =>
              item.embalagemPrecoCentavos === null ? "—" : formatarReais(item.embalagemPrecoCentavos),
          },
          {
            key: "custo",
            header: "Custo",
            renderCell: (item: LinhaDaTabela) =>
              item.custoPorUnidadeBaseCentavos === null
                ? "—"
                : textoDoCusto(item.custoPorUnidadeBaseCentavos, item.unidadeBase),
          },
        ]
      : []),
    { key: "situacao", header: "Situação", renderCell: (item) => (item.ativo ? "Ativo" : "Inativo") },
  ]

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center">
            <Heading level={1}>Insumos</Heading>
            <HStack gap={2} hAlign="end">
              {podeEditar ? <Button label={importando ? "Fechar importação" : "Importar CSV"} variant="secondary" onClick={() => setImportando(!importando)} /> : null}
              {podeEditar ? <Button label="Preço rápido" variant="secondary" href="/insumos/precos" /> : null}
              {podeEditar ? <Button label="Novo insumo" variant="primary" href="/insumos/novo" /> : null}
            </HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {podeEditar && importando ? <ImportarCsv aoImportar={() => setTentativa((valor) => valor + 1)} /> : null}
            <HStack gap={3} wrap="wrap" vAlign="end">
              <TextInput
                label="Buscar insumo"
                isLabelHidden
                placeholder="Buscar pelo nome"
                startIcon="search"
                value={filtros.busca}
                onChange={(busca) => setFiltros((f) => ({ ...f, busca }))}
              />
              <Selector
                label="Categoria"
                placeholder="Todas"
                hasClear
                value={filtros.categoriaId}
                onChange={(categoriaId) => setFiltros((f) => ({ ...f, categoriaId }))}
                options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
              />
              <Selector
                label="Situação"
                value={filtros.ativo}
                onChange={(valor) => setFiltros((f) => ({ ...f, ativo: (valor ?? "true") as Filtros["ativo"] }))}
                options={[
                  { value: "true", label: "Ativos" },
                  { value: "false", label: "Inativos" },
                  { value: "todos", label: "Todos" },
                ]}
              />
            </HStack>

            {estado === "erro" ? (
              <Banner
                status="error"
                title="Não foi possível carregar os insumos"
                description="Verifique a conexão e tente de novo."
                collapsible={false}
                endContent={<Button label="Tentar de novo" variant="secondary" size="sm" onClick={() => setTentativa((t) => t + 1)} />}
              />
            ) : null}

            {itens.length === 0 && estado !== "carregando" ? (
              filtrando ? (
                <EmptyState
                  title="Nenhum insumo encontrado"
                  description="Tente outra busca ou limpe os filtros."
                  actions={
                    <Button
                      label="Limpar filtros"
                      variant="secondary"
                      onClick={() => setFiltros({ busca: "", categoriaId: null, ativo: "true" })}
                    />
                  }
                />
              ) : (
                <EmptyState
                  title="Nenhum insumo cadastrado"
                  description="Insumos são a base do custo: cadastre o que você compra para calcular receitas e produtos."
                  actions={podeEditar ? <Button label="Cadastrar insumo" variant="primary" href="/insumos/novo" /> : undefined}
                />
              )
            ) : (
              <Table
                data={itens as LinhaDaTabela[]}
                columns={colunas}
                idKey="id"
                density="balanced"
                hasHover
                emptyState={estado === "carregando" ? <Text type="supporting">Carregando…</Text> : false}
              />
            )}

            {cursor ? (
              <Button label="Carregar mais" variant="secondary" isLoading={carregandoMais} onClick={carregarMais} />
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
