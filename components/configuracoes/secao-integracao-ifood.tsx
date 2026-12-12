"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { atualizar, excluir } from "@/lib/http/cliente"

export type StatusConexaoIfood = {
  conexao: {
    id: string
    merchantIdExterno: string
    nomeLoja: string | null
    status: "ATIVA" | "PAUSADA" | "REVOGADA"
    vinculadaEm: string
    ultimoEventoEm: string | null
  } | null
  itensSemMapeamento: number
}

export type MapeamentoIfood = {
  id: string
  idItemExterno: string
  nomeExterno: string
  produtoId: string | null
  produtoNome: string | null
} & Record<string, unknown>

const rotuloStatus = { ATIVA: "Conectada", PAUSADA: "Pausada", REVOGADA: "Revogada" } as const

type Props = {
  podeRevogar: boolean
  statusInicial: StatusConexaoIfood
  mapeamentosInicial: MapeamentoIfood[]
  produtosInicial: { value: string; label: string }[]
}

export function SecaoIntegracaoIfood({
  podeRevogar,
  statusInicial,
  mapeamentosInicial,
  produtosInicial,
}: Props) {
  const [status, setStatus] = useState(statusInicial)
  const [mapeamentos, setMapeamentos] = useState(mapeamentosInicial)
  const [produtos] = useState(produtosInicial)
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [confirmacao, setConfirmacao] = useState(false)
  const [revogando, setRevogando] = useState(false)

  async function salvarMapeamento(item: MapeamentoIfood, produtoId: string | null) {
    setErro("")
    try {
      await atualizar("/api/v1/integracoes/ifood/mapeamentos", {
        idItemExterno: item.idItemExterno,
        nomeExterno: item.nomeExterno,
        produtoId,
      })
      const produtoNome = produtoId ? produtos.find((p) => p.value === produtoId)?.label ?? null : null
      setMapeamentos((atuais) =>
        atuais.map((m) =>
          m.idItemExterno === item.idItemExterno ? { ...m, produtoId, produtoNome } : m,
        ),
      )
      setMensagem("Mapeamento salvo.")
      setStatus((s) => {
        const antes = item.produtoId ? 0 : 1
        const depois = produtoId ? 0 : 1
        return { ...s, itensSemMapeamento: Math.max(0, s.itensSemMapeamento - antes + depois) }
      })
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o mapeamento.")
    }
  }

  async function confirmarRevogacao() {
    setRevogando(true)
    setErro("")
    try {
      await excluir("/api/v1/integracoes/ifood")
      setConfirmacao(false)
      setMensagem("Conexão iFood revogada.")
      setStatus((s) =>
        s.conexao
          ? {
              ...s,
              conexao: { ...s.conexao, status: "REVOGADA" },
            }
          : s,
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível revogar.")
    } finally {
      setRevogando(false)
    }
  }

  const colunas: TableColumn<MapeamentoIfood>[] = [
    { key: "nome", header: "Item no iFood", renderCell: (m) => m.nomeExterno },
    { key: "id", header: "Código", renderCell: (m) => m.idItemExterno },
    {
      key: "produto",
      header: "Produto Pratio",
      renderCell: (m) => (
        <AutocompleteDeReferencia
          label="Produto"
          value={m.produtoId ?? ""}
          options={produtos}
          onChange={(id) => {
            void salvarMapeamento(m, id)
          }}
          emptySearchText="Nenhum produto encontrado."
        />
      ),
    },
  ]

  return (
    <VStack gap={5}>
      <Heading level={2}>iFood</Heading>
      <Text type="supporting">
        Pedidos do iFood entram no kanban com taxas do canal. O vínculo da loja é feito pelo suporte no piloto.
      </Text>
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}
      <Card>
        <VStack gap={4}>
          {status.conexao ? (
            <>
              <Text weight="semibold">{rotuloStatus[status.conexao.status]}</Text>
              <Text type="supporting">
                Loja: {status.conexao.nomeLoja || status.conexao.merchantIdExterno}
              </Text>
              <Text type="supporting">
                Último evento:{" "}
                {status.conexao.ultimoEventoEm
                  ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(
                      new Date(status.conexao.ultimoEventoEm),
                    )
                  : "nenhum ainda"}
              </Text>
              <Text type="supporting">{status.itensSemMapeamento} item(ns) sem mapeamento</Text>
              {podeRevogar && status.conexao.status !== "REVOGADA" ? (
                <HStack gap={3}>
                  <Button label="Revogar conexão" variant="destructive" onClick={() => setConfirmacao(true)} />
                </HStack>
              ) : null}
            </>
          ) : (
            <Text type="supporting">Nenhuma loja iFood vinculada a este negócio ainda.</Text>
          )}
        </VStack>
      </Card>
      {mapeamentos.length ? (
        <VStack gap={3}>
          <Heading level={3}>Mapeamento de itens</Heading>
          <Table aria-label="Mapeamentos iFood" columns={colunas} data={mapeamentos} idKey="id" hasHover />
        </VStack>
      ) : (
        <Text type="supporting">Nenhum item recebido ainda.</Text>
      )}
      <ConfirmacaoDestrutiva
        aberta={confirmacao}
        aoFechar={() => setConfirmacao(false)}
        titulo="Revogar conexão iFood?"
        descricao="Novos pedidos desta loja deixam de entrar no Pratio até um novo vínculo."
        rotuloAcao="Revogar"
        carregando={revogando}
        aoConfirmar={() => void confirmarRevogacao()}
      />
    </VStack>
  )
}
