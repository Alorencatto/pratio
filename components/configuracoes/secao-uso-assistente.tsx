"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { consultar } from "@/lib/http/cliente"
import type { consultarUsoDoAssistente, listarMensagensDoAssistente } from "@/lib/services/assistente/uso"

type Uso = Awaited<ReturnType<typeof consultarUsoDoAssistente>>
type Historico = Awaited<ReturnType<typeof listarMensagensDoAssistente>>
type Linha = Uso["chamadas"][number] & { id: string; usuario: string }

const origem = { FATURADO: "Faturado", ESTIMADO: "Estimado" } as Record<string, string>
const numero = new Intl.NumberFormat("pt-BR")
const dataLocal = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

function formatarCusto(linha: Linha) {
  if (!linha.moeda || linha.custoEmMicrounidades === null) return "Indisponível"
  const valor = new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: linha.moeda, maximumFractionDigits: 6,
  }).format(Number(linha.custoEmMicrounidades) / 1_000_000)
  return `${valor} · ${origem[linha.origemCusto] ?? linha.origemCusto}`
}

const colunas: TableColumn<Linha>[] = [
  { key: "usuario", header: "Usuário", renderCell: (linha) => linha.usuario },
  { key: "modelo", header: "Modelo", renderCell: (linha) => `${linha.modelo} · ${linha.provedor}` },
  { key: "chamadas", header: "Chamadas", renderCell: (linha) => numero.format(linha.total) },
  { key: "tokens", header: "Tokens totais", renderCell: (linha) => linha.tokensTotal === null ? "Indisponível" : numero.format(linha.tokensTotal) },
  { key: "custo", header: "Custo", renderCell: formatarCusto },
]

export function SecaoUsoAssistente() {
  const [de, setDe] = useState("")
  const [ate, setAte] = useState("")
  const [modelo, setModelo] = useState("")
  const [buscaUsuario, setBuscaUsuario] = useState("")
  const [uso, setUso] = useState<Uso | null>(null)
  const [historico, setHistorico] = useState<Historico | null>(null)
  const [usuarioHistorico, setUsuarioHistorico] = useState("")
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)

  const nomes = new Map(uso?.usuarios.map(({ id, nome }) => [id, nome]))
  const corresponde = (id: string) => (nomes.get(id) ?? id).toLocaleLowerCase("pt-BR").includes(buscaUsuario.trim().toLocaleLowerCase("pt-BR"))
  const linhas = uso?.chamadas.filter((linha) => corresponde(linha.userId)).map((linha) => ({
    ...linha,
    usuario: nomes.get(linha.userId) ?? linha.userId,
    id: JSON.stringify([linha.userId, linha.modelo, linha.provedor, linha.moeda, linha.origemCusto]),
  })) ?? []
  const usuariosComMensagens = [...new Set(uso?.mensagens.map((item) => item.userId) ?? [])].filter(corresponde)

  async function carregarUso() {
    setOcupado(true)
    setErro("")
    try {
      const params = new URLSearchParams()
      if (de) params.set("de", de)
      if (ate) params.set("ate", ate)
      if (modelo.trim()) params.set("modelo", modelo.trim())
      setUso(await consultar<Uso>(`/api/v1/assistente/uso?${params}`))
      setHistorico(null)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar o uso de IA.")
    } finally {
      setOcupado(false)
    }
  }

  async function carregarHistorico(userId: string, cursor?: string) {
    setOcupado(true)
    setErro("")
    try {
      const params = new URLSearchParams({ userId })
      if (cursor) params.set("cursor", cursor)
      const pagina = await consultar<Historico>(`/api/v1/assistente/uso/mensagens?${params}`)
      setHistorico((anterior) => ({
        ...pagina,
        mensagens: cursor && anterior ? [...anterior.mensagens, ...pagina.mensagens] : pagina.mensagens,
      }))
      setUsuarioHistorico(userId)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar as mensagens.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={4}>
      <Heading level={3}>Uso de IA</Heading>
      <HStack gap={3} wrap="wrap">
        <TextInput label="Data inicial" value={de} onChange={setDe} placeholder="AAAA-MM-DD" />
        <TextInput label="Data final" value={ate} onChange={setAte} placeholder="AAAA-MM-DD" />
        <TextInput label="Modelo" value={modelo} onChange={setModelo} />
        <TextInput label="Usuário" value={buscaUsuario} onChange={setBuscaUsuario} />
      </HStack>
      <Button label="Consultar uso" onClick={carregarUso} isLoading={ocupado} />
      {erro ? <Text role="alert">{erro}</Text> : null}
      {uso ? (
        <VStack gap={3}>
          <Text>Período: {uso.periodo.de} a {uso.periodo.ate}</Text>
          {linhas.length ? <Table data={linhas} columns={colunas} idKey="id" /> : <Text>Nenhuma chamada encontrada.</Text>}
          {usuariosComMensagens.map((userId) => {
            const mensagens = uso.mensagens.filter((item) => item.userId === userId)
            const nome = nomes.get(userId) ?? userId
            const entradas = mensagens.find((item) => item.direcao === "ENTRADA")?.total ?? 0
            const saidas = mensagens.find((item) => item.direcao === "SAIDA")?.total ?? 0
            return (
              <HStack key={userId} gap={3} wrap="wrap">
                <Text>{nome} · {entradas} recebidas · {saidas} respostas registradas</Text>
                <Button label={`Ver histórico de ${nome}`} onClick={() => carregarHistorico(userId)} isDisabled={ocupado} />
              </HStack>
            )
          })}
        </VStack>
      ) : null}
      {historico ? (
        <VStack gap={3}>
          <Heading level={4}>Histórico de {nomes.get(usuarioHistorico) ?? usuarioHistorico}</Heading>
          {historico.mensagens.map((mensagem) => (
            <VStack key={mensagem.id} gap={1}>
              <Text>{dataLocal.format(new Date(mensagem.ocorreuEm))} · {mensagem.direcao === "ENTRADA" ? "Usuário" : "Assistente"}</Text>
              <Text>{mensagem.texto ?? "Texto indisponível."}</Text>
            </VStack>
          ))}
          {historico.proximoCursor ? <Button label="Carregar mais" isDisabled={ocupado} onClick={() => carregarHistorico(usuarioHistorico, historico.proximoCursor ?? undefined)} /> : null}
        </VStack>
      ) : null}
    </VStack>
  )
}
