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
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useCallback, useEffect, useState } from "react"

import { AbasDeImportacao } from "./abas-de-importacao"

import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import type { ItemDeInsumo } from "@/lib/services/insumos"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"

import { formatarQuantidade, formatarReais, ROTULO_UNIDADE_BASE, textoDoCusto } from "./formatacao"

/** A tabela genérica exige linhas com índice de string; o item tipado continua sendo a fonte. */
type LinhaDaTabela = ItemDeInsumo & Record<string, unknown>

interface Props {
  inicial: PaginaComCursor<ItemDeInsumo>
  categorias: { id: string; nome: string }[]
  podeEditar: boolean
  verCusto: boolean
  permiteNutricao: boolean
}

/** RF-101 e RF-104: lista de insumos com busca, categoria e situação. */
export function ListaDeInsumos({ inicial, categorias, podeEditar, verCusto, permiteNutricao }: Props) {
  const showToast = useToast()
  useEffect(() => {
    const mensagem = sessionStorage.getItem("insumos:toast")
    if (!mensagem) return
    sessionStorage.removeItem("insumos:toast")
    showToast({ body: mensagem, uniqueID: "insumo-salvo" })
  }, [showToast])
  const filtros = useFiltrosDaUrl()
  const categoriaId = filtros.obter("categoriaId")
  const [importando, setImportando] = useState(false)
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const chave = `${filtros.busca.trim()}|${categoriaId ?? ""}|${filtros.ativo}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const p = new URLSearchParams({ ativo: filtros.ativo, limite: String(limite) })
    if (filtros.busca.trim()) p.set("busca", filtros.busca.trim())
    if (categoriaId) p.set("categoriaId", categoriaId)
    if (cursor) p.set("cursor", cursor)
    return `/api/v1/insumos?${p}`
  }, [filtros.busca, filtros.ativo, categoriaId])
  const paginacao = usePaginacaoPorCursor({ inicial, filtrosChave: chave, limite: LIMITE_PADRAO_LISTA, montarUrl })
  const itens = paginacao.itens
  const filtrando = filtros.busca.trim() !== "" || categoriaId !== null || filtros.ativo !== "true"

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
    ...(permiteNutricao
      ? [
          {
            key: "alergenicos",
            header: "Alergênicos",
            renderCell: (item: LinhaDaTabela) => (item.alergenicosInformados ? "Informado" : "Não informado"),
          },
        ]
      : []),
    { key: "situacao", header: "Situação", renderCell: (item) => (item.ativo ? "Ativo" : "Inativo") },
  ]

  function descricaoDoCartao(item: ItemDeInsumo) {
    const partes: string[] = []
    if (verCusto) {
      const preco = item.embalagemPrecoCentavos === null ? "—" : formatarReais(item.embalagemPrecoCentavos)
      const custo = item.custoPorUnidadeBaseCentavos === null ? "—" : textoDoCusto(item.custoPorUnidadeBaseCentavos, item.unidadeBase)
      partes.push(`Preço: ${preco} · Custo: ${custo}`)
    }
    if (permiteNutricao) partes.push(`Alergênicos: ${item.alergenicosInformados ? "informado" : "não informado"}`)
    return partes.length ? partes.join(" · ") : undefined
  }

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>Insumos</Heading>
              <Text type="supporting">
                Cadastro de ingredientes e embalagens usados nas receitas. Saldos e movimentações ficam em{" "}
                <Link href="/estoque" type="supporting">Estoque</Link>.
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap">
              {podeEditar ? <Button label={importando ? "Fechar importação" : "Importar insumos"} variant="secondary" onClick={() => setImportando(!importando)} /> : null}
              {podeEditar ? <Button label="Atualizar preços" variant="secondary" href="/insumos/precos" /> : null}
              {podeEditar ? <Button label="Novo insumo" variant="primary" href="/insumos/novo" /> : null}
            </HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {podeEditar && importando ? (
              <AbasDeImportacao aoImportar={paginacao.recarregar} permiteNutricao={permiteNutricao} />
            ) : null}
            {!importando ? (
              <>
                <HStack gap={3} wrap="wrap" vAlign="end">
                  <TextInput
                    label="Buscar insumo"
                    isLabelHidden
                    placeholder="Buscar pelo nome"
                    startIcon="search"
                    value={filtros.busca}
                    onChange={(busca) => filtros.alterar("busca", busca)}
                  />
                  <Selector
                    label="Categoria"
                    placeholder="Todas"
                    hasClear
                    value={categoriaId}
                    onChange={(valor) => filtros.alterar("categoriaId", valor)}
                    options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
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

                {permiteNutricao && itens.some((item) => !item.alergenicosInformados) ? (
                  <Text type="supporting">
                    Insumos com “Alergênicos: não informado” impedem que a etiqueta fique pronta. Abra o insumo para declarar.
                  </Text>
                ) : null}

                {paginacao.erro !== null ? (
                  <Banner
                    status="error"
                    title="Não foi possível carregar os insumos"
                    description="Verifique a conexão e tente de novo."
                    collapsible={false}
                    endContent={<Button label="Tentar de novo" variant="secondary" size="sm" onClick={paginacao.recarregar} />}
                  />
                ) : null}

                {itens.length === 0 && !paginacao.carregando ? (
                  filtrando ? (
                    <EmptyState
                      title="Nenhum insumo encontrado"
                      description="Tente outra busca ou limpe os filtros."
                      actions={
                        <Button
                          label="Limpar filtros"
                          variant="secondary"
                          onClick={() => filtros.limpar(["busca", "categoriaId", "ativo"])}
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
                  isMobile ? <VStack gap={2}>{itens.map((item) => <CartaoDeLista key={item.id} titulo={item.nome} subtitulo={`${item.categoria?.nome ?? "Sem categoria"} · ${formatarQuantidade(item.embalagemQtde)} ${ROTULO_UNIDADE_BASE[item.unidadeBase]}`} descricao={descricaoDoCartao(item)} status={item.ativo ? undefined : { variant: "neutral", label: "Inativo" }} href={podeEditar ? `/insumos/${item.id}` : undefined} />)}</VStack> : <Table data={itens as LinhaDaTabela[]} columns={colunas} idKey="id" density="balanced" hasHover />
                )}

                <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de insumos" />
              </>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
