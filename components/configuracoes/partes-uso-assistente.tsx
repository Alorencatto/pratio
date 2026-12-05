"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { consultarUsoDoAssistente, listarMensagensDoAssistente } from "@/lib/services/assistente/uso"

export type Uso = Awaited<ReturnType<typeof consultarUsoDoAssistente>>
export type Historico = Awaited<ReturnType<typeof listarMensagensDoAssistente>>
export type Linha = Uso["chamadas"][number] & { id: string; usuario: string }

const origem = { FATURADO: "Faturado", ESTIMADO: "Estimado" } as Record<string, string>
export const numero = new Intl.NumberFormat("pt-BR")
const dataLocal = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

function formatarCusto(moeda: string | null, micro: string | null, origemCusto: string) {
  if (!moeda || micro === null) return "Indisponível"
  const valor = new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: moeda, maximumFractionDigits: 6,
  }).format(Number(micro) / 1_000_000)
  return `${valor} · ${origem[origemCusto] ?? origemCusto}`
}

export function resumirCusto(linhas: Linha[]) {
  const comCusto = linhas.filter((linha) => linha.moeda && linha.custoEmMicrounidades !== null)
  if (!comCusto.length) return "Indisponível"
  if (new Set(comCusto.map((linha) => linha.moeda)).size > 1) return "Várias moedas"
  const total = comCusto.reduce((soma, linha) => soma + Number(linha.custoEmMicrounidades), 0)
  const origemCusto = comCusto.every((l) => l.origemCusto === "FATURADO") ? "FATURADO" : "ESTIMADO"
  return formatarCusto(comCusto[0].moeda!, String(total), origemCusto).split(" · ")[0]
}

export const colunasUso: TableColumn<Linha>[] = [
  { key: "usuario", header: "Usuário", renderCell: (linha) => linha.usuario },
  { key: "modelo", header: "Modelo", renderCell: (linha) => `${linha.modelo} · ${linha.provedor}` },
  { key: "chamadas", header: "Chamadas", renderCell: (linha) => numero.format(linha.total) },
  { key: "tokens", header: "Tokens", renderCell: (linha) => linha.tokensTotal === null ? "Indisponível" : numero.format(linha.tokensTotal) },
  { key: "custo", header: "Custo", renderCell: (linha) => formatarCusto(linha.moeda, linha.custoEmMicrounidades, linha.origemCusto) },
]

function Indicador({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <Card padding={4} variant="muted" elevation="none">
      <VStack gap={1}>
        <Text type="supporting" color="secondary">{rotulo}</Text>
        <Text weight="semibold">{valor}</Text>
      </VStack>
    </Card>
  )
}

export function ResultadoUsoAssistente({
  uso, linhas, buscaUsuario, usuariosComMensagens, nomes, usuarioHistorico, acao, ocupado, onHistorico,
}: {
  uso: Uso
  linhas: Linha[]
  buscaUsuario: string
  usuariosComMensagens: string[]
  nomes: Map<string, string>
  usuarioHistorico: string
  acao: "uso" | "historico" | null
  ocupado: boolean
  onHistorico: (userId: string) => void
}) {
  const totalChamadas = linhas.reduce((soma, linha) => soma + linha.total, 0)
  const totalTokens = linhas.reduce((soma, linha) => soma + (linha.tokensTotal ?? 0), 0)
  const totalMensagens = usuariosComMensagens.reduce((soma, userId) => {
    return soma + (uso.mensagens.filter((item) => item.userId === userId).reduce((acc, item) => acc + item.total, 0))
  }, 0)

  return (
    <VStack gap={5}>
      <HStack gap={3} wrap="wrap">
        <Indicador rotulo="Chamadas" valor={numero.format(totalChamadas)} />
        <Indicador rotulo="Tokens" valor={totalTokens ? numero.format(totalTokens) : "Indisponível"} />
        <Indicador rotulo="Custo" valor={resumirCusto(linhas)} />
        <Indicador rotulo="Mensagens" valor={numero.format(totalMensagens)} />
      </HStack>

      <VStack gap={3}>
        <Heading level={4}>Chamadas por usuário e modelo</Heading>
        {linhas.length ? <Table data={linhas} columns={colunasUso} idKey="id" hasHover /> : (
          <EmptyState
            isCompact
            title="Nenhuma chamada no período"
            description={buscaUsuario.trim()
              ? "Nenhum usuário corresponde ao filtro informado."
              : "Não há consumo de modelo registrado neste intervalo."}
          />
        )}
      </VStack>

      <VStack gap={3}>
        <Heading level={4}>Mensagens por usuário</Heading>
        {usuariosComMensagens.length ? (
          <Card padding={0} elevation="none">
            <List hasDividers density="compact" edge="bleed">
              {usuariosComMensagens.map((userId) => {
                const mensagens = uso.mensagens.filter((item) => item.userId === userId)
                const nome = nomes.get(userId) ?? userId
                const entradas = mensagens.find((item) => item.direcao === "ENTRADA")?.total ?? 0
                const saidas = mensagens.find((item) => item.direcao === "SAIDA")?.total ?? 0
                const aberto = usuarioHistorico === userId
                return (
                  <ListItem
                    key={userId}
                    label={nome}
                    description={`${numero.format(entradas)} recebidas · ${numero.format(saidas)} respostas`}
                    endContent={
                      <Button
                        label={aberto ? "Atualizar histórico" : "Ver histórico"}
                        variant="secondary"
                        size="sm"
                        isDisabled={ocupado && !(acao === "historico" && aberto)}
                        isLoading={acao === "historico" && aberto}
                        onClick={() => onHistorico(userId)}
                      />
                    }
                  />
                )
              })}
            </List>
          </Card>
        ) : (
          <EmptyState isCompact title="Nenhuma mensagem no período" description="Não há mensagens auditadas para os filtros atuais." />
        )}
      </VStack>
    </VStack>
  )
}

export function HistoricoUsoAssistente({
  historico, nome, carregando, onMais,
}: {
  historico: Historico
  nome: string
  carregando: boolean
  onMais: () => void
}) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={4}>Histórico de {nome}</Heading>
          <Text type="supporting" color="secondary">
            Mensagens mais recentes primeiro. Texto indisponível após 90 dias.
          </Text>
        </VStack>
        {historico.mensagens.length ? (
          <List hasDividers density="compact">
            {historico.mensagens.map((mensagem) => (
              <ListItem
                key={mensagem.id}
                label={mensagem.direcao === "ENTRADA" ? "Usuário" : "Assistente"}
                description={<Text type="supporting" color="secondary">{mensagem.texto ?? "Texto indisponível (expirado ou omitido)."}</Text>}
                endContent={<Text type="supporting" color="secondary">{dataLocal.format(new Date(mensagem.ocorreuEm))}</Text>}
                align="start"
              />
            ))}
          </List>
        ) : (
          <EmptyState isCompact title="Sem mensagens" description="Não há histórico para este usuário." />
        )}
        {historico.proximoCursor ? (
          <Button label="Carregar mais" variant="secondary" isLoading={carregando} onClick={onMais} />
        ) : null}
      </VStack>
    </Card>
  )
}
