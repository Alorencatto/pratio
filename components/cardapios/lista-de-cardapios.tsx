"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { postar, ErroApi } from "@/lib/http/cliente"

interface CardapioLinha extends Record<string, unknown> {
  id: string
  titulo: string
  tipo: string
  dataInicio: string
  dataFim: string
  publicado: boolean
  totalItens: number
  totalPedidos: number
}

function data(valor: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(`${valor}T00:00:00Z`))
}

export function ListaDeCardapios({ cardapios, slug, urlBase }: { cardapios: CardapioLinha[]; slug: string; urlBase: string }) {
  const router = useRouter()
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState("")

  async function executar(id: string, acao: "publicar" | "despublicar" | "copiar") {
    setErro("")
    setOcupado(`${id}:${acao}`)
    try {
      const resultado = await postar<{ id?: string }>(`/api/v1/cardapios/${id}/${acao}`, acao === "copiar" ? {} : undefined)
      router.refresh()
      if (acao === "copiar" && resultado.id) router.push(`/cardapios/${resultado.id}`)
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível atualizar o cardápio.")
    } finally { setOcupado("") }
  }

  const colunas: TableColumn<CardapioLinha>[] = [
    { key: "titulo", header: "Cardápio", renderCell: (menu) => <Link href={`/cardapios/${menu.id}`}>{menu.titulo}</Link> },
    { key: "periodo", header: "Período", renderCell: (menu) => `${data(menu.dataInicio)} – ${data(menu.dataFim)}` },
    { key: "itens", header: "Itens", renderCell: (menu) => menu.totalItens },
    { key: "status", header: "Publicação", renderCell: (menu) => <StatusDot variant={menu.publicado ? "success" : "neutral"} label={menu.publicado ? "Publicado" : "Rascunho"} /> },
    { key: "pedidos", header: "Pedidos", renderCell: (menu) => menu.totalPedidos },
    { key: "acoes", header: "Ações", renderCell: (menu) => <HStack gap={2} wrap="wrap">
      <Button label={menu.publicado ? "Despublicar" : "Publicar"} variant="secondary" size="sm" isLoading={ocupado === `${menu.id}:${menu.publicado ? "despublicar" : "publicar"}`} onClick={() => executar(menu.id, menu.publicado ? "despublicar" : "publicar")} />
      <Button label="Copiar semana" variant="ghost" size="sm" isLoading={ocupado === `${menu.id}:copiar`} onClick={() => executar(menu.id, "copiar")} />
    </HStack> },
  ]

  return <VStack gap={4}>
    <HStack gap={3} vAlign="center" wrap="wrap">
      <VStack gap={0}><Heading level={1}>Cardápios</Heading><Text type="supporting">Organize o que estará disponível na vitrine.</Text></VStack>
      <Link href="/cardapios/novo">Criar cardápio</Link>
    </HStack>
    {erro ? <Banner status="error" title="Não foi possível concluir" description={erro} collapsible={false} /> : null}
    {cardapios.length ? <>
      <Table data={cardapios} columns={colunas} idKey="id" emptyState={<EmptyState title="Nenhum cardápio" />} />
      {cardapios.filter((menu) => menu.publicado).map((menu) => {
        const url = new URL(`/${slug}`, urlBase).toString()
        const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Confira o cardápio: ${url}`)}`
        return <HStack key={menu.id} gap={3} vAlign="center" wrap="wrap">
          <Image src={`/api/v1/cardapios/${menu.id}/qrcode`} alt={`QR code do cardápio ${menu.titulo}`} width={112} height={112} unoptimized />
          <VStack gap={1}><Heading level={3}>Compartilhe {menu.titulo}</Heading><Link href={url} target="_blank" rel="noreferrer">{url}</Link><Link href={whatsapp} target="_blank" rel="noreferrer">Compartilhar no WhatsApp</Link></VStack>
        </HStack>
      })}
    </> : <EmptyState title="Ainda não há cardápios" description="Crie um cardápio para escolher os produtos e abrir a vitrine." actions={<Link href="/cardapios/novo">Criar cardápio</Link>} />}
  </VStack>
}
