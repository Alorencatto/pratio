"use client"

import { useEffect, useRef, useState } from "react"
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

import { formatarEnderecoResumo, type EnderecoFormatavel } from "@/lib/domain/cliente"
import { ROTULO_ORIGEM_CLIENTE } from "@/lib/domain/rotulos"
import type { OrigemCliente } from "@/lib/generated/prisma/enums"
import { consultar } from "@/lib/http/cliente"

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
  const [linhas, setLinhas] = useState<ClienteListaItem[]>(itensIniciais)
  const [cursor, setCursor] = useState<string | null>(proximoCursorInicial)
  const [busca, setBusca] = useState("")
  const [ativo, setAtivo] = useState("true")
  const [carregando, setCarregando] = useState(false)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const primeira = useRef(true)

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    const timer = setTimeout(async () => {
      setCarregando(true)
      try {
        const q = new URLSearchParams({ ativo, limite: "50" })
        if (busca.trim()) q.set("busca", busca.trim())
        const pagina = await consultar<{ itens: ClienteListaItem[]; proximoCursor: string | null }>(
          `/api/v1/clientes?${q}`,
        )
        setLinhas(pagina.itens)
        setCursor(pagina.proximoCursor)
        setErro(false)
      } catch {
        setErro(true)
      } finally {
        setCarregando(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [busca, ativo, tentativa])

  async function carregarMais() {
    if (!cursor || carregandoMais) return
    setCarregandoMais(true)
    try {
      const q = new URLSearchParams({ ativo, limite: "50", cursor })
      if (busca.trim()) q.set("busca", busca.trim())
      const pagina = await consultar<{ itens: ClienteListaItem[]; proximoCursor: string | null }>(
        `/api/v1/clientes?${q}`,
      )
      setLinhas((atuais) => [...atuais, ...pagina.itens])
      setCursor(pagina.proximoCursor)
      setErro(false)
    } catch {
      setErro(true)
    } finally {
      setCarregandoMais(false)
    }
  }

  const colunas: TableColumn<Linha>[] = [
    {
      key: "nome",
      header: "Cliente",
      renderCell: (c) => <Link href={`/clientes/${c.id}`}>{c.nome}</Link>,
    },
    { key: "telefone", header: "Telefone", renderCell: (c) => c.telefone },
    {
      key: "endereco",
      header: "Endereço padrão",
      renderCell: (c) => (c.enderecoPadrao ? formatarEnderecoResumo(c.enderecoPadrao) : "—"),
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
                placeholder="Buscar por nome ou telefone"
                startIcon="search"
                type="search"
                value={busca}
                onChange={setBusca}
              />
              <Selector
                label="Situação"
                value={ativo}
                onChange={(v) => setAtivo(v ?? "true")}
                options={[
                  { value: "true", label: "Ativos" },
                  { value: "false", label: "Inativos" },
                  { value: "todos", label: "Todos" },
                ]}
              />
            </HStack>

            {erro ? (
              <Banner
                status="error"
                title="Não foi possível carregar os clientes"
                description="Verifique sua conexão e tente novamente."
                collapsible={false}
                endContent={
                  <Button
                    label="Tentar de novo"
                    variant="secondary"
                    onClick={() => setTentativa((v) => v + 1)}
                  />
                }
              />
            ) : null}

            {carregando ? <Text color="secondary">Atualizando lista…</Text> : null}

            {linhas.length === 0 ? (
              <EmptyState
                title="Nenhum cliente encontrado"
                description={
                  busca.trim()
                    ? "Tente buscar por outro nome ou telefone."
                    : "Cadastre um cliente manualmente ou receba pedidos pela vitrine pública."
                }
                actions={
                  <Button label="Cadastrar cliente" variant="primary" href="/clientes/novo" />
                }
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
                      c.enderecoPadrao?.bairro,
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
              <Table data={linhas as Linha[]} columns={colunas} idKey="id" hasHover />
            )}

            {cursor ? (
              <HStack hAlign="center">
                <Button
                  label={carregandoMais ? "Carregando…" : "Carregar mais"}
                  variant="secondary"
                  isLoading={carregandoMais}
                  onClick={() => void carregarMais()}
                />
              </HStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
