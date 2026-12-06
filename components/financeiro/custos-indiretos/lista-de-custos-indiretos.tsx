"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { ROTULO_CATEGORIA_CUSTO } from "@/lib/domain/custos-indiretos-rotulos"
import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, excluir } from "@/lib/http/cliente"

type Item = {
  id: string
  nome: string
  categoria: string
  ativo: boolean
  valorMensalCentavos: number
  vigenteDesde: string | null
}

function rotuloCategoria(categoria: string) {
  return (ROTULO_CATEGORIA_CUSTO as Record<string, string>)[categoria] ?? categoria
}

export function ListaDeCustosIndiretos({
  inicial,
  totalMensalVigenteCentavos,
}: {
  inicial: Item[]
  totalMensalVigenteCentavos: number
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const router = useRouter()
  const [itens, setItens] = useState(inicial)
  const [desativando, setDesativando] = useState<Item | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function confirmarDesativacao() {
    if (!desativando) return
    setOcupado(true)
    setErro(null)
    try {
      await excluir(`/api/v1/custos-indiretos/${desativando.id}`)
      setItens((atuais) => atuais.map((c) => (c.id === desativando.id ? { ...c, ativo: false } : c)))
      setDesativando(null)
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível desativar o custo.")
    } finally {
      setOcupado(false)
    }
  }

  const colunas: TableColumn<Item & Record<string, unknown>>[] = [
    {
      key: "nome",
      header: "Custo",
      renderCell: (custo) => (
        <Link href={`/financeiro/custos-indiretos/${custo.id}/editar`} weight="semibold">
          {custo.nome}
        </Link>
      ),
    },
    {
      key: "categoria",
      header: "Categoria",
      renderCell: (custo) => rotuloCategoria(custo.categoria),
    },
    {
      key: "valor",
      header: "Valor mensal",
      renderCell: (custo) => formatarReais(custo.valorMensalCentavos),
    },
    {
      key: "vigencia",
      header: "Vigente desde",
      renderCell: (custo) => (custo.vigenteDesde ? dataBrasileira(custo.vigenteDesde) : "—"),
    },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (custo) => (
        <StatusDot variant={custo.ativo ? "success" : "neutral"} label={custo.ativo ? "Ativo" : "Inativo"} />
      ),
    },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (custo) => (
        <HStack gap={2}>
          <Button label="Editar" size="sm" variant="secondary" href={`/financeiro/custos-indiretos/${custo.id}/editar`} />
          {custo.ativo ? (
            <Button label="Desativar" size="sm" variant="ghost" onClick={() => setDesativando(custo)} />
          ) : null}
        </HStack>
      ),
    },
  ]

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>Custos indiretos</Heading>
              <Text color="secondary">
                Total vigente do mês: {formatarReais(totalMensalVigenteCentavos)}. Usado no rateio e no fechamento.
              </Text>
            </VStack>
            <Button label="Novo custo" variant="primary" href="/financeiro/custos-indiretos/novo" />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
            {itens.length === 0 ? (
              <EmptyState
                title="Nenhum custo indireto"
                description="Cadastre luz, água, gás, aluguel e outros custos mensais."
                actions={<Button label="Novo custo" href="/financeiro/custos-indiretos/novo" variant="primary" />}
              />
            ) : celular ? (
              <VStack gap={3}>
                {itens.map((custo) => (
                  <CartaoDeLista
                    key={custo.id}
                    titulo={custo.nome}
                    subtitulo={rotuloCategoria(custo.categoria)}
                    valor={formatarReais(custo.valorMensalCentavos)}
                    status={{
                      label: custo.ativo ? "Ativo" : "Inativo",
                      variant: custo.ativo ? "success" : "neutral",
                    }}
                    href={`/financeiro/custos-indiretos/${custo.id}/editar`}
                    acoes={
                      custo.ativo
                        ? [{ id: "desativar", label: "Desativar", onClick: () => setDesativando(custo), isDestructive: true }]
                        : undefined
                    }
                  />
                ))}
              </VStack>
            ) : (
              <Table data={itens} columns={colunas} idKey="id" />
            )}
            <Button label="Voltar ao Financeiro" variant="ghost" href="/financeiro" />
          </VStack>
          <ConfirmacaoDestrutiva
            aberta={Boolean(desativando)}
            aoFechar={() => setDesativando(null)}
            titulo="Desativar custo indireto?"
            descricao="O custo deixa de entrar no rateio e no fechamento. O histórico de valores permanece."
            rotuloAcao="Desativar"
            carregando={ocupado}
            aoConfirmar={confirmarDesativacao}
          />
        </LayoutContent>
      }
    />
  )
}
