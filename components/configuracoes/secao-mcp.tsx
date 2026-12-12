"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useClipboard } from "@astryxdesign/core/hooks"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { consultar, excluir, postar } from "@/lib/http/cliente"

type TokenMcp = {
  id: string
  nome: string
  prefixo: string
  criadoEm: string
  ultimoUsoEm: string | null
  ultimaOrigemCliente: string | null
  revogadoEm: string | null
  usuario: { id: string; nome: string; email: string }
} & Record<string, unknown>

type TokenCriado = {
  id: string
  nome: string
  prefixo: string
  token: string
  url: string
  criadoEm: string
}

function dataLocal(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso))
}

const TOOLS_DOCUMENTADAS = [
  "pratio_resumo_hoje",
  "pratio_pedidos",
  "pratio_pedido_detalhe",
  "pratio_entregas",
  "pratio_producao",
  "pratio_lista_compras",
  "pratio_estoque",
  "pratio_alertas",
  "pratio_margens",
]

export function SecaoMcp() {
  const [tokens, setTokens] = useState<TokenMcp[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [nome, setNome] = useState("")
  const [criando, setCriando] = useState(false)
  const [criado, setCriado] = useState<TokenCriado | null>(null)
  const [confirmacao, setConfirmacao] = useState<TokenMcp | null>(null)
  const [revogando, setRevogando] = useState(false)
  const [urlMcp] = useState(() =>
    typeof window !== "undefined" ? `${window.location.origin}/api/mcp` : "/api/mcp",
  )
  const { copy: copiar, isCopied: copiado } = useClipboard({ announce: "Token copiado" })
  const { copy: copiarUrl, isCopied: urlCopiada } = useClipboard({ announce: "URL copiada" })

  async function carregar(opcoes: { marcarCarregando?: boolean } = {}) {
    if (opcoes.marcarCarregando) setCarregando(true)
    setErro("")
    try {
      const dados = await consultar<{ itens: TokenMcp[] }>("/api/v1/assistente/tokens-mcp")
      setTokens(dados.itens)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os tokens.")
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    let cancelado = false
    void consultar<{ itens: TokenMcp[] }>("/api/v1/assistente/tokens-mcp")
      .then((dados) => {
        if (!cancelado) setTokens(dados.itens)
      })
      .catch((e: unknown) => {
        if (!cancelado) setErro(e instanceof Error ? e.message : "Não foi possível carregar os tokens.")
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  async function criar() {
    setErro("")
    setMensagem("")
    setCriando(true)
    try {
      const resultado = await postar<TokenCriado>("/api/v1/assistente/tokens-mcp", { nome })
      setCriado(resultado)
      setNome("")
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar o token.")
    } finally {
      setCriando(false)
    }
  }

  async function confirmarRevogacao() {
    if (!confirmacao) return
    setRevogando(true)
    setErro("")
    try {
      await excluir(`/api/v1/assistente/tokens-mcp/${confirmacao.id}`)
      setConfirmacao(null)
      setMensagem("Token revogado. A próxima chamada com ele recebe 401.")
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível revogar o token.")
    } finally {
      setRevogando(false)
    }
  }

  const ativos = tokens.filter((t) => !t.revogadoEm)
  const revogados = tokens.filter((t) => t.revogadoEm)

  const colunas: TableColumn<TokenMcp>[] = [
    { key: "nome", header: "Nome", renderCell: (t) => t.nome },
    { key: "prefixo", header: "Prefixo", renderCell: (t) => t.prefixo },
    { key: "autor", header: "Criado por", renderCell: (t) => t.usuario.nome },
    { key: "criado", header: "Criado em", renderCell: (t) => dataLocal(t.criadoEm) },
    {
      key: "uso",
      header: "Último uso",
      renderCell: (t) => (t.ultimoUsoEm ? dataLocal(t.ultimoUsoEm) : "—"),
    },
    {
      key: "origem",
      header: "Última origem",
      renderCell: (t) => t.ultimaOrigemCliente ?? "—",
    },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (t) =>
        t.revogadoEm ? (
          <Text type="supporting" color="secondary">
            Revogado
          </Text>
        ) : (
          <Button label="Revogar" variant="secondary" size="sm" onClick={() => setConfirmacao(t)} />
        ),
    },
  ]

  return (
    <VStack gap={5}>
      <VStack gap={2}>
        <Heading level={2}>Conectar IA (MCP)</Heading>
        <Text type="supporting" color="secondary">
          Conecte o Claude, o ChatGPT ou outro cliente MCP ao Pratio com um token pessoal. As consultas
          usam os dados do seu negócio e ficam registradas na auditoria.
        </Text>
      </VStack>

      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}

      {criado ? (
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3}>Token criado — copie agora</Heading>
            <Banner
              status="warning"
              title="Os dados que você consultar pelo MCP passam pelo provedor de IA que você escolher. Guarde o token como uma senha; ele não será mostrado de novo."
              collapsible={false}
            />
            <TextInput label="Token" value={criado.token} isReadOnly />
            <HStack gap={3} vAlign="center">
              <Button
                label={copiado ? "Copiado" : "Copiar token"}
                variant="primary"
                onClick={() => void copiar(criado.token)}
              />
              <Button label="Fechar" variant="secondary" onClick={() => setCriado(null)} />
            </HStack>
            <Text type="supporting" color="secondary">
              URL do servidor: {urlMcp || criado.url}
            </Text>
            <Button
              label={urlCopiada ? "URL copiada" : "Copiar URL"}
              variant="secondary"
              size="sm"
              onClick={() => void copiarUrl(urlMcp || `${window.location.origin}${criado.url}`)}
            />
          </VStack>
        </Card>
      ) : (
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3}>Criar token</Heading>
            <TextInput
              label="Nome do token"
              description='Ex.: "Claude do notebook"'
              value={nome}
              onChange={setNome}
              placeholder="Claude do notebook"
            />
            <HStack gap={3}>
              <Button
                label="Criar token"
                variant="primary"
                isLoading={criando}
                isDisabled={nome.trim().length < 2}
                onClick={() => void criar()}
              />
            </HStack>
            {urlMcp ? (
              <Text type="supporting" color="secondary">
                Endpoint: {urlMcp}
              </Text>
            ) : null}
          </VStack>
        </Card>
      )}

      <VStack gap={3}>
        <Heading level={3}>Tokens</Heading>
        {carregando ? (
          <Text type="supporting" color="secondary">
            Carregando…
          </Text>
        ) : tokens.length === 0 ? (
          <EmptyState
            title="Nenhum token MCP ainda"
            description="Crie um token para conectar seu cliente de IA ao Pratio. Só Dono e Gerente podem criar e gerenciar tokens."
            actions={<Button label="Criar token" variant="primary" onClick={() => setNome("Claude do notebook")} />}
          />
        ) : (
          <VStack gap={4}>
            {ativos.length > 0 ? <Table data={ativos} columns={colunas} idKey="id" hasHover /> : null}
            {revogados.length > 0 ? (
              <VStack gap={2}>
                <Text type="supporting" color="secondary">
                  Revogados
                </Text>
                <Table data={revogados} columns={colunas} idKey="id" hasHover />
              </VStack>
            ) : null}
          </VStack>
        )}
      </VStack>

      <VStack gap={2}>
        <Heading level={3}>Tools disponíveis</Heading>
        <Text type="supporting" color="secondary">
          {TOOLS_DOCUMENTADAS.join(", ")}
        </Text>
      </VStack>

      <ConfirmacaoDestrutiva
        aberta={Boolean(confirmacao)}
        aoFechar={() => setConfirmacao(null)}
        titulo="Revogar token?"
        descricao={
          confirmacao
            ? `O token “${confirmacao.nome}” (${confirmacao.prefixo}…) deixará de funcionar imediatamente.`
            : ""
        }
        rotuloAcao="Revogar"
        aoConfirmar={() => void confirmarRevogacao()}
        carregando={revogando}
      />
    </VStack>
  )
}
