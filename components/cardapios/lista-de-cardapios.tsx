"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Link } from "@astryxdesign/core/Link"
import { StackItem } from "@astryxdesign/core/Stack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { Selector } from "@astryxdesign/core/Selector"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel } from "@/lib/domain/rotulos"
import { ErroApi, postar } from "@/lib/http/cliente"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"

import { CartaoCardapio } from "./cartao-cardapio"

interface CardapioLinha extends Record<string, unknown> {
  id: string
  titulo: string
  tipo: string
  dataInicio: ISODateString
  dataFim: ISODateString
  publicado: boolean
  totalItens: number
  totalPedidos: number
}

function formatarPeriodo(inicio: ISODateString, fim: ISODateString, hoje: ISODateString) {
  if (inicio === fim) return dataAmigavel(inicio, hoje)
  return `${dataAmigavel(inicio, hoje)} – ${dataAmigavel(fim, hoje)}`
}

export function ListaDeCardapios({
  cardapios,
  proximoCursor,
  slug,
  urlBase,
  hoje,
}: {
  cardapios: CardapioLinha[]
  proximoCursor: string | null
  slug: string
  urlBase: string
  hoje: ISODateString
}) {
  const router = useRouter()
  const avisar = useToast()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState("")
  const filtros = useFiltrosDaUrl()
  const publicado = filtros.obter("publicado") ?? "todos"
  const chave = `${filtros.busca.trim()}|${publicado}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const parametros = new URLSearchParams({ limite: String(limite), publicado })
    if (filtros.busca.trim()) parametros.set("busca", filtros.busca.trim())
    if (cursor) parametros.set("cursor", cursor)
    return `/api/v1/cardapios?${parametros}`
  }, [filtros.busca, publicado])
  const paginacao = usePaginacaoPorCursor({ inicial: { itens: cardapios, proximoCursor }, filtrosChave: chave, limite: 50, montarUrl })
  const linhas = paginacao.itens

  async function executar(id: string, acao: "publicar" | "despublicar" | "copiar") {
    setErro("")
    setOcupado(`${id}:${acao}`)
    try {
      const resultado = await postar<{ id?: string }>(
        `/api/v1/cardapios/${id}/${acao}`,
        acao === "copiar" ? {} : undefined,
      )
      router.refresh()
      if (acao === "copiar" && resultado.id) router.push(`/cardapios/${resultado.id}`)
      else paginacao.recarregar()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível atualizar o cardápio.")
    } finally {
      setOcupado("")
    }
  }

  const urlVitrine = new URL(`/${slug}`, urlBase).toString()

  const colunas: TableColumn<CardapioLinha>[] = [
    { key: "titulo", header: "Cardápio", renderCell: (menu) => <Link href={`/cardapios/${menu.id}`}>{menu.titulo}</Link> },
    { key: "periodo", header: "Período", renderCell: (menu) => formatarPeriodo(menu.dataInicio, menu.dataFim, hoje) },
    { key: "itens", header: "Itens", renderCell: (menu) => menu.totalItens },
    {
      key: "status",
      header: "Publicação",
      renderCell: (menu) => (
        <StatusDot
          variant={menu.publicado ? "success" : "neutral"}
          label={menu.publicado ? "Publicado" : "Rascunho"}
        />
      ),
    },
    { key: "pedidos", header: "Pedidos", renderCell: (menu) => menu.totalPedidos },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (menu) => (
        <HStack gap={2} wrap="wrap">
          <Button
            label={menu.publicado ? "Despublicar" : "Publicar"}
            variant="secondary"
            size="sm"
            isLoading={ocupado === `${menu.id}:${menu.publicado ? "despublicar" : "publicar"}`}
            onClick={() => executar(menu.id, menu.publicado ? "despublicar" : "publicar")}
          />
          <Button
            label="Copiar semana"
            variant="ghost"
            size="sm"
            isLoading={ocupado === `${menu.id}:copiar`}
            onClick={() => executar(menu.id, "copiar")}
          />
        </HStack>
      ),
    },
  ]

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={0}>
            <Heading level={1}>Cardápios</Heading>
            <Text type="supporting">Organize o que estará disponível na vitrine.</Text>
          </VStack>
        </StackItem>
        <Button label="Criar cardápio" href="/cardapios/novo" variant="primary" size="lg" />
      </HStack>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label="Buscar cardápio" isLabelHidden placeholder="Buscar pelo título" startIcon="search" value={filtros.busca} onChange={(valor) => filtros.alterar("busca", valor)} />
        <Selector label="Publicação" value={publicado} onChange={(valor) => filtros.alterar("publicado", valor ?? "todos")} options={[{ value: "todos", label: "Todos" }, { value: "true", label: "Publicados" }, { value: "false", label: "Rascunhos" }]} />
      </HStack>
      {erro ? <Banner status="error" title="Não foi possível concluir" description={erro} collapsible={false} /> : null}
      {paginacao.erro ? <Banner status="error" title="Não foi possível carregar os cardápios" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar novamente" variant="secondary" onClick={paginacao.recarregar} />} /> : null}
      {linhas.length ? (
        celular ? (
          <VStack gap={3}>
            {linhas.map((menu) => (
              <CartaoCardapio
                key={menu.id}
                cardapio={{
                  id: menu.id,
                  titulo: menu.titulo,
                  periodo: formatarPeriodo(menu.dataInicio, menu.dataFim, hoje),
                  publicado: menu.publicado,
                  itens: menu.totalItens,
                  pedidos: menu.totalPedidos,
                  url: urlVitrine,
                }}
                ocupado={ocupado.startsWith(`${menu.id}:`)}
                onAviso={(texto) => avisar({ body: texto, uniqueID: `cardapio-aviso-${menu.id}` })}
                onAcao={(acao) => void executar(menu.id, acao)}
              />
            ))}
          </VStack>
        ) : (
          <>
            <Table data={linhas} columns={colunas} idKey="id" emptyState={<EmptyState title="Nenhum cardápio" />} />
            {linhas
              .filter((menu) => menu.publicado)
              .map((menu) => {
                const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Confira o cardápio: ${urlVitrine}`)}`
                return (
                  <HStack key={menu.id} gap={3} vAlign="center" wrap="wrap">
                    <Image
                      src={`/api/v1/cardapios/${menu.id}/qrcode`}
                      alt={`QR code do cardápio ${menu.titulo}`}
                      width={112}
                      height={112}
                      unoptimized
                    />
                    <VStack gap={1}>
                      <Heading level={3}>Compartilhe {menu.titulo}</Heading>
                      <Link href={urlVitrine} target="_blank" rel="noreferrer">
                        {urlVitrine}
                      </Link>
                      <Link href={whatsapp} target="_blank" rel="noreferrer">
                        Compartilhar no WhatsApp
                      </Link>
                    </VStack>
                  </HStack>
                )
              })}
          </>
        )
      ) : paginacao.carregando ? <Text color="secondary">Carregando cardápios…</Text> : (
        <EmptyState
          title={filtros.busca || publicado !== "todos" ? "Nenhum cardápio encontrado" : "Ainda não há cardápios"}
          description={filtros.busca || publicado !== "todos" ? "Tente outra busca ou limpe os filtros." : "Crie um cardápio para escolher os produtos e abrir a vitrine."}
          actions={filtros.busca || publicado !== "todos" ? <Button label="Limpar filtros" variant="secondary" onClick={() => filtros.limpar(["busca", "publicado"])} /> : <Button label="Criar cardápio" href="/cardapios/novo" variant="primary" size="lg" />}
        />
      )}
      <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de cardápios" />
    </VStack>
  )
}
