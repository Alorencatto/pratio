"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Switch } from "@astryxdesign/core/Switch"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { aplicarParcial, excluir, postar } from "@/lib/http/cliente"

type Vinculo = {
  id: string
  canal: "TELEGRAM" | "WHATSAPP"
  usuarioCanal: string
  chatId: string
  resumoDiarioAtivo: boolean
  createdAt: string
  usuario: { id: string; nome: string; email: string }
} & Record<string, unknown>

type CodigoGerado = { codigo: string; expiraEm: string; minutosValidade: number }

const rotuloCanal: Record<"TELEGRAM" | "WHATSAPP", string> = {
  TELEGRAM: "Telegram",
  WHATSAPP: "WhatsApp",
}

function dataLocal(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso))
}

export function SecaoAssistente({ inicial }: { inicial: Vinculo[] }) {
  const [vinculos, setVinculos] = useState(inicial)
  const [codigo, setCodigo] = useState<CodigoGerado | null>(null)
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [gerando, setGerando] = useState(false)
  const [revogando, setRevogando] = useState(false)
  const [confirmacao, setConfirmacao] = useState<Vinculo | null>(null)

  async function gerarCodigo() {
    setErro("")
    setMensagem("")
    setGerando(true)
    try {
      const gerado = await postar<CodigoGerado>("/api/v1/assistente/codigos", {})
      setCodigo(gerado)
      setMensagem(
        `Código válido por ${gerado.minutosValidade} minutos. No Telegram: /start ${gerado.codigo}. No WhatsApp: envie só ${gerado.codigo} para o número da Pratio.`,
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o código.")
    } finally {
      setGerando(false)
    }
  }

  async function alternarResumo(vinculo: Vinculo, resumoDiarioAtivo: boolean) {
    setErro("")
    try {
      await aplicarParcial(`/api/v1/assistente/vinculos/${vinculo.id}`, { resumoDiarioAtivo })
      setVinculos((atuais) =>
        atuais.map((item) => (item.id === vinculo.id ? { ...item, resumoDiarioAtivo } : item)),
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível atualizar o resumo diário.")
    }
  }

  async function confirmarRevogacao() {
    if (!confirmacao) return
    setRevogando(true)
    setErro("")
    try {
      await excluir(`/api/v1/assistente/vinculos/${confirmacao.id}`)
      setConfirmacao(null)
      setMensagem("Vínculo revogado.")
      setVinculos((atuais) => atuais.filter((item) => item.id !== confirmacao.id))
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível revogar o vínculo.")
    } finally {
      setRevogando(false)
    }
  }

  const colunas: TableColumn<Vinculo>[] = [
    { key: "canal", header: "Canal", renderCell: (v) => rotuloCanal[v.canal] },
    { key: "usuario", header: "Usuário", renderCell: (v) => v.usuario.nome },
    { key: "idCanal", header: "ID no canal", renderCell: (v) => v.usuarioCanal },
    {
      key: "resumo",
      header: "Resumo diário",
      renderCell: (v) => (
        <Switch
          label="Resumo diário"
          isLabelHidden
          value={v.resumoDiarioAtivo}
          onChange={(ligado) => {
            void alternarResumo(v, ligado)
          }}
        />
      ),
    },
    { key: "criado", header: "Vinculado em", renderCell: (v) => dataLocal(v.createdAt) },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (v) => (
        <Button label="Revogar" variant="secondary" size="sm" onClick={() => setConfirmacao(v)} />
      ),
    },
  ]

  return (
    <VStack gap={5}>
      <VStack gap={2}>
        <Heading level={2}>Assistente por chat</Heading>
        <Text type="supporting" color="secondary">
          Vincule seu Telegram ou WhatsApp ao Pratio com um código de uso único. O assistente respeita o seu
          papel e as permissões do painel.
        </Text>
      </VStack>

      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}

      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={3}>Gerar código de vínculo</Heading>
          <Text type="supporting" color="secondary">
            O código tem 6 dígitos, vale 10 minutos e só pode ser usado uma vez. No Telegram, envie /start
            seguido do código. No WhatsApp, envie só os 6 dígitos para o número da Pratio.
          </Text>
          <HStack gap={3} vAlign="center">
            <Button label="Gerar código" variant="primary" isLoading={gerando} onClick={() => void gerarCodigo()} />
            {codigo ? <Text weight="semibold">{codigo.codigo}</Text> : null}
          </HStack>
          {codigo ? (
            <Text type="supporting" color="secondary">
              Expira em {dataLocal(codigo.expiraEm)}.
            </Text>
          ) : null}
        </VStack>
      </Card>

      <VStack gap={3}>
        <Heading level={3}>Vínculos ativos</Heading>
        {vinculos.length === 0 ? (
          <Text type="supporting" color="secondary">
            Nenhum canal vinculado ainda.
          </Text>
        ) : (
          <Table data={vinculos} columns={colunas} idKey="id" hasHover />
        )}
      </VStack>

      <ConfirmacaoDestrutiva
        aberta={Boolean(confirmacao)}
        aoFechar={() => setConfirmacao(null)}
        titulo="Revogar vínculo?"
        descricao={
          confirmacao
            ? `O ${rotuloCanal[confirmacao.canal]} de ${confirmacao.usuario.nome} deixará de acessar o assistente.`
            : ""
        }
        rotuloAcao="Revogar"
        aoConfirmar={() => void confirmarRevogacao()}
        carregando={revogando}
      />
    </VStack>
  )
}
