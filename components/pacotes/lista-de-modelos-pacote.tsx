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
import { formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, excluir } from "@/lib/http/cliente"

export type ModeloPacoteLista = {
  id: string
  nome: string
  quantidadeUnidades: number
  precoCentavos: number
  validadeDias: number | null
  ativo: boolean
  valorUnitarioCentavos: number
}

export function ListaDeModelosPacote({ inicial }: { inicial: ModeloPacoteLista[] }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const router = useRouter()
  const [itens, setItens] = useState(inicial)
  const [desativando, setDesativando] = useState<ModeloPacoteLista | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function confirmarDesativacao() {
    if (!desativando) return
    setOcupado(true)
    setErro(null)
    try {
      await excluir(`/api/v1/pacotes/modelos/${desativando.id}`)
      setItens((atuais) => atuais.map((m) => (m.id === desativando.id ? { ...m, ativo: false } : m)))
      setDesativando(null)
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível desativar o modelo.")
    } finally {
      setOcupado(false)
    }
  }

  const colunas: TableColumn<ModeloPacoteLista & Record<string, unknown>>[] = [
    {
      key: "nome",
      header: "Modelo",
      renderCell: (m) => (
        <Link href={`/pacotes/${m.id}/editar`} weight="semibold">
          {m.nome}
        </Link>
      ),
    },
    { key: "qtde", header: "Unidades", renderCell: (m) => String(m.quantidadeUnidades) },
    { key: "preco", header: "Preço", renderCell: (m) => formatarReais(m.precoCentavos) },
    { key: "unitario", header: "Unitário", renderCell: (m) => formatarReais(m.valorUnitarioCentavos) },
    {
      key: "validade",
      header: "Validade",
      renderCell: (m) => (m.validadeDias ? `${m.validadeDias} dias` : "Sem validade"),
    },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (m) => (
        <HStack gap={2} vAlign="center">
          <StatusDot variant={m.ativo ? "success" : "neutral"} label={m.ativo ? "Ativo" : "Inativo"} />
          <Text>{m.ativo ? "Ativo" : "Inativo"}</Text>
        </HStack>
      ),
    },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (m) =>
        m.ativo ? (
          <Button label="Desativar" size="sm" variant="ghost" onClick={() => setDesativando(m)} />
        ) : null,
    },
  ]

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>Pacotes</Heading>
              <Text color="secondary">Modelos pré-pagos vendidos aos clientes.</Text>
            </VStack>
            <Button label="Novo modelo" variant="primary" href="/pacotes/novo" />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
            {itens.length === 0 ? (
              <EmptyState
                title="Nenhum modelo de pacote"
                description="Crie um pacote como “10 marmitas fit” para vender saldo de unidades."
                actions={<Button label="Novo modelo" href="/pacotes/novo" variant="primary" />}
              />
            ) : celular ? (
              <VStack gap={3}>
                {itens.map((m) => (
                  <CartaoDeLista
                    key={m.id}
                    titulo={m.nome}
                    href={`/pacotes/${m.id}/editar`}
                    subtitulo={`${m.quantidadeUnidades} un · ${formatarReais(m.precoCentavos)}`}
                    status={{ variant: m.ativo ? "success" : "neutral", label: m.ativo ? "Ativo" : "Inativo" }}
                    acoes={
                      m.ativo
                        ? [{ id: "desativar", label: "Desativar", onClick: () => setDesativando(m), isDestructive: true }]
                        : undefined
                    }
                  />
                ))}
              </VStack>
            ) : (
              <Table data={itens} columns={colunas} idKey="id" />
            )}
          </VStack>
          <ConfirmacaoDestrutiva
            aberta={Boolean(desativando)}
            aoFechar={() => setDesativando(null)}
            titulo="Desativar modelo?"
            descricao={
              desativando
                ? `O modelo “${desativando.nome}” deixa de aparecer na venda. Pacotes já vendidos continuam válidos.`
                : ""
            }
            rotuloAcao="Desativar"
            carregando={ocupado}
            aoConfirmar={confirmarDesativacao}
          />
        </LayoutContent>
      }
    />
  )
}
