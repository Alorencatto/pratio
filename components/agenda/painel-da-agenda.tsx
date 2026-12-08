"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { List, ListItem } from "@astryxdesign/core/List"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { rotuloDaSituacao } from "@/lib/domain/agenda"
import type { ISODateString } from "@/lib/domain/datas"
import { formatarDataBr } from "@/lib/domain/formatacao"
import { formatarReais, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import { consultar, ErroApi } from "@/lib/http/cliente"
import type { StatusPedido } from "@/lib/generated/prisma/enums"

import { CalendarioDaAgenda, LegendaDaAgenda, type DiaDaAgenda } from "./calendario-da-agenda"

type DiaDetalhe = {
  data: ISODateString
  situacao: DiaDaAgenda["situacao"]
  motivoBloqueio: string | null
  pedidos: number
  unidades: number
  faturamentoCentavos: number | null
  encomendas: { id: string; numero: number; status: string; cliente: string; unidades: number; totalCentavos: number | null }[]
}

function mesAnterior(mes: string) {
  const [ano, numero] = mes.split("-").map(Number)
  const data = new Date(Date.UTC(ano!, numero! - 2, 1))
  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`
}

function mesSeguinte(mes: string) {
  const [ano, numero] = mes.split("-").map(Number)
  const data = new Date(Date.UTC(ano!, numero!, 1))
  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`
}

function rotuloDoMes(mes: string) {
  const [ano, numero] = mes.split("-").map(Number)
  const texto = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(ano!, numero! - 1, 1)))
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function PainelDaAgenda({
  mes,
  dias,
  categorias,
  produtos,
  categoriaId,
  produtoId,
}: {
  mes: string
  dias: DiaDaAgenda[]
  categorias: { id: string; nome: string }[]
  produtos: { id: string; nome: string }[]
  categoriaId: string
  produtoId: string
}) {
  const router = useRouter()
  const [selecionado, setSelecionado] = useState<ISODateString | null>(null)
  const [detalhe, setDetalhe] = useState<DiaDetalhe | null>(null)
  const [erro, setErro] = useState("")

  function ir(proximo: { mes?: string; categoriaId?: string; produtoId?: string }) {
    const params = new URLSearchParams()
    params.set("mes", proximo.mes ?? mes)
    const categoria = proximo.categoriaId ?? categoriaId
    const produto = proximo.produtoId ?? produtoId
    if (categoria) params.set("categoriaId", categoria)
    if (produto) params.set("produtoId", produto)
    router.push(`/agenda?${params.toString()}`)
  }

  async function abrir(data: ISODateString) {
    setSelecionado(data)
    setErro("")
    try {
      setDetalhe(await consultar<DiaDetalhe>(`/api/v1/agenda/dia?data=${data}`))
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível abrir o dia.")
    }
  }

  return (
    <Layout
      contentWidth={1120}
      header={<LayoutHeader hasDivider><Heading level={1}>Agenda</Heading></LayoutHeader>}
      content={
        <LayoutContent role="main">
          <VStack gap={4}>
            <HStack gap={2} wrap="wrap" vAlign="center">
              <Button label="Mês anterior" variant="secondary" onClick={() => ir({ mes: mesAnterior(mes) })} />
              <Heading level={2}>{rotuloDoMes(mes)}</Heading>
              <Button label="Próximo mês" variant="secondary" onClick={() => ir({ mes: mesSeguinte(mes) })} />
            </HStack>
            <HStack gap={3} wrap="wrap">
              <Selector
                label="Categoria"
                value={categoriaId}
                onChange={(valor) => ir({ categoriaId: valor ?? "", produtoId: "" })}
                options={[{ value: "", label: "Todas" }, ...categorias.map((categoria) => ({ value: categoria.id, label: categoria.nome }))]}
              />
              <Selector
                label="Produto"
                value={produtoId}
                onChange={(valor) => ir({ produtoId: valor ?? "" })}
                options={[{ value: "", label: "Todos" }, ...produtos.map((produto) => ({ value: produto.id, label: produto.nome }))]}
              />
            </HStack>
            <LegendaDaAgenda />
            {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
            <CalendarioDaAgenda dias={dias} selecionado={selecionado} aoSelecionar={(data) => void abrir(data)} />
            {detalhe ? (
              <VStack gap={2}>
                <Heading level={2}>{formatarDataBr(detalhe.data)}</Heading>
                <Text>{rotuloDaSituacao(detalhe.situacao, detalhe.motivoBloqueio)} · {detalhe.pedidos === 1 ? "1 pedido" : `${detalhe.pedidos} pedidos`} · {detalhe.unidades === 1 ? "1 unidade" : `${detalhe.unidades} unidades`}{detalhe.faturamentoCentavos === null ? "" : ` · ${formatarReais(detalhe.faturamentoCentavos)}`}</Text>
                {detalhe.encomendas.length ? (
                  <List hasDividers>
                    {detalhe.encomendas.map((pedido) => (
                      <ListItem
                        key={pedido.id}
                        label={`#${pedido.numero} · ${pedido.cliente}`}
                        description={`${ROTULO_STATUS_PEDIDO[pedido.status as StatusPedido] ?? pedido.status} · ${pedido.unidades} un.${pedido.totalCentavos === null ? "" : ` · ${formatarReais(pedido.totalCentavos)}`}`}
                        href={`/pedidos/${pedido.id}`}
                      />
                    ))}
                  </List>
                ) : <Text color="secondary">Nenhum pedido neste dia.</Text>}
              </VStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
