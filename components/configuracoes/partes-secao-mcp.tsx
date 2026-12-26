"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { useClipboard } from "@astryxdesign/core/hooks"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

export type TokenMcp = {
  id: string
  nome: string
  prefixo: string
  criadoEm: string
  ultimoUsoEm: string | null
  ultimaOrigemCliente: string | null
  revogadoEm: string | null
  usuario: { id: string; nome: string; email: string }
} & Record<string, unknown>

export type TokenCriado = {
  id: string
  nome: string
  prefixo: string
  token: string
  url: string
  criadoEm: string
}

export type ChamadaMcp = {
  id: string
  tool: string
  status: string
  origemCliente: string | null
  quando: string
  tokenId: string
}

export function dataLocal(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso))
}

export const TOOLS_DOCUMENTADAS = [
  "pratio_resumo_hoje",
  "pratio_pedidos",
  "pratio_pedido_detalhe",
  "pratio_entregas",
  "pratio_producao",
  "pratio_lista_compras",
  "pratio_estoque",
  "pratio_alertas",
  "pratio_margens",
  "pratio_agenda",
  "pratio_clientes",
  "pratio_produtos",
  "pratio_fechamento",
  "pratio_cmv",
  "pratio_cliente_pedidos",
  "pratio_pacotes_cliente",
  "pratio_pacote_extrato",
  "pratio_estoque_produtos",
  "pratio_lotes",
  "pratio_movimentacoes_insumo",
  "pratio_receitas",
  "pratio_receita",
  "pratio_alergenicos",
  "pratio_nutricao",
  "pratio_compras",
  "pratio_compra",
  "pratio_fornecedores",
  "pratio_ordem_do_dia",
  "pratio_ordens_periodo",
  "pratio_marcacoes_periodo",
  "pratio_pix_pedido",
  "pratio_mensagem_pedido",
  "pratio_cardapio",
  "pratio_comparativo",
  "pratio_pedido_preparar",
  "pratio_pedido_mudar_status",
  "pratio_pedido_cancelar",
  "pratio_pedido_registrar_pagamento",
  "pratio_lista_marcar_comprado",
  "pratio_lista_gerar",
  "pratio_acao_confirmar",
  "pratio_acao_cancelar",
  "pratio_acao_desfazer",
  "pratio_compra_ler_itens",
  "pratio_compra_preparar",
]

const PROMPTS_EXEMPLO = [
  "Qual o resumo de hoje no Pratio?",
  "O que tenho de produção nesta semana?",
  "Quais insumos estão abaixo do mínimo?",
  "Mude o pedido 42 para EM_PRODUCAO (prepare e confirme).",
  "Cancele o pedido 42 com motivo: cliente desistiu (prepare e confirme).",
  "Registre uma compra: 2 kg de farinha a R$ 18,90.",
  "Busque o cliente Ana, o produto Pão e prepare um pedido de retirada para amanhã (depois confirme).",
]

function snippetCodex(url: string, token: string) {
  return [
    `export PRATIO_MCP_TOKEN='${token}'`,
    `codex mcp add pratio --url ${url} --bearer-token-env-var PRATIO_MCP_TOKEN`,
  ].join("\n")
}

function snippetClaude(url: string, token: string) {
  return [
    `URL: ${url}`,
    "Auth: Bearer (cole o token abaixo)",
    token,
  ].join("\n")
}

export function CardTokenCriadoMcp({
  criado,
  urlFinal,
  aoFechar,
}: {
  criado: TokenCriado
  urlFinal: string
  aoFechar: () => void
}) {
  const { copy: copiar, isCopied: copiado } = useClipboard({ announce: "Token copiado" })
  const { copy: copiarUrl, isCopied: urlCopiada } = useClipboard({ announce: "URL copiada" })
  const { copy: copiarSnippet, isCopied: snippetCopiado } = useClipboard({ announce: "Snippet copiado" })

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <Heading level={3}>Token criado — copie agora</Heading>
        <Banner
          status="warning"
          title="Os dados que você consultar ou alterar pelo MCP passam pelo provedor de IA que você escolher. Guarde o token como uma senha; ele não será mostrado de novo."
          collapsible={false}
        />
        <TextInput label="Token" value={criado.token} isReadOnly />
        <HStack gap={3} vAlign="center">
          <Button
            label={copiado ? "Copiado" : "Copiar token"}
            variant="primary"
            onClick={() => void copiar(criado.token)}
          />
          <Button label="Fechar" variant="secondary" onClick={aoFechar} />
        </HStack>
        <Text type="supporting" color="secondary">
          URL do servidor: {urlFinal}
        </Text>
        <Button
          label={urlCopiada ? "URL copiada" : "Copiar URL"}
          variant="secondary"
          size="sm"
          onClick={() => void copiarUrl(urlFinal)}
        />
        <VStack gap={2}>
          <Heading level={4}>Codex</Heading>
          <Text type="supporting" color="secondary">
            {snippetCodex(urlFinal, criado.token)}
          </Text>
          <Button
            label={snippetCopiado ? "Snippet copiado" : "Copiar snippet Codex"}
            variant="secondary"
            size="sm"
            onClick={() => void copiarSnippet(snippetCodex(urlFinal, criado.token))}
          />
        </VStack>
        <VStack gap={2}>
          <Heading level={4}>Claude / HTTP</Heading>
          <Text type="supporting" color="secondary">
            {snippetClaude(urlFinal, criado.token)}
          </Text>
          <Button
            label="Copiar bloco Claude"
            variant="secondary"
            size="sm"
            onClick={() => void copiarSnippet(snippetClaude(urlFinal, criado.token))}
          />
        </VStack>
      </VStack>
    </Card>
  )
}

export function CardPromptsMcp() {
  const { copy: copiarPrompt, isCopied: promptCopiado } = useClipboard({ announce: "Prompt copiado" })
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={3}>Experimente perguntar</Heading>
        <Text type="supporting" color="secondary">
          Depois de conectar o cliente, use um destes prompts.
        </Text>
        {PROMPTS_EXEMPLO.map((prompt) => (
          <HStack key={prompt} gap={3} vAlign="center">
            <Text type="supporting">{prompt}</Text>
            <Button
              label={promptCopiado ? "Copiado" : "Copiar"}
              variant="secondary"
              size="sm"
              onClick={() => void copiarPrompt(prompt)}
            />
          </HStack>
        ))}
      </VStack>
    </Card>
  )
}

export function TabelaChamadasMcp({ chamadas }: { chamadas: ChamadaMcp[] }) {
  const colunasUso: TableColumn<ChamadaMcp>[] = [
    { key: "quando", header: "Quando", renderCell: (c) => dataLocal(c.quando) },
    { key: "tool", header: "Tool", renderCell: (c) => c.tool },
    { key: "status", header: "Status", renderCell: (c) => c.status },
    { key: "origem", header: "Cliente", renderCell: (c) => c.origemCliente ?? "—" },
  ]
  return (
    <VStack gap={3}>
      <Heading level={3}>Últimas chamadas</Heading>
      {chamadas.length === 0 ? (
        <Text type="supporting" color="secondary">
          Nenhuma chamada MCP registrada ainda.
        </Text>
      ) : (
        <Table data={chamadas} columns={colunasUso} idKey="id" hasHover />
      )}
    </VStack>
  )
}
