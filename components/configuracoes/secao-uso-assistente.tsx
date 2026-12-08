"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState, type ComponentProps } from "react"

import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { consultar } from "@/lib/http/cliente"

import {
  HistoricoUsoAssistente,
  ResultadoUsoAssistente,
  type Historico,
  type Linha,
  type Uso,
} from "./partes-uso-assistente"

type DataAstryx = NonNullable<ComponentProps<typeof DateInput>["value"]>
type Acao = "uso" | "historico" | null

type Cota = {
  usado: number
  limite: number | null
  restantes: number | null
  estado: string
  renovaEm: string
  extrasMes?: number
}

export function SecaoUsoAssistente() {
  const [de, setDe] = useState<DataAstryx | undefined>()
  const [ate, setAte] = useState<DataAstryx | undefined>()
  const [modelo, setModelo] = useState("")
  const [buscaUsuario, setBuscaUsuario] = useState("")
  const [uso, setUso] = useState<Uso | null>(null)
  const [cota, setCota] = useState<Cota | null>(null)
  const [historico, setHistorico] = useState<Historico | null>(null)
  const [usuarioHistorico, setUsuarioHistorico] = useState("")
  const [erro, setErro] = useState("")
  const [acao, setAcao] = useState<Acao>(null)

  const nomes = new Map(uso?.usuarios.map(({ id, nome }) => [id, nome]))
  const corresponde = (id: string) =>
    (nomes.get(id) ?? id).toLocaleLowerCase("pt-BR").includes(buscaUsuario.trim().toLocaleLowerCase("pt-BR"))
  const linhas: Linha[] = uso?.chamadas.filter((linha) => corresponde(linha.userId)).map((linha) => ({
    ...linha,
    usuario: nomes.get(linha.userId) ?? linha.userId,
    id: JSON.stringify([linha.userId, linha.modelo, linha.provedor, linha.moeda, linha.origemCusto]),
  })) ?? []
  const usuariosComMensagens = [...new Set(uso?.mensagens.map((item) => item.userId) ?? [])].filter(corresponde)

  async function carregarUso() {
    setAcao("uso")
    setErro("")
    try {
      const params = new URLSearchParams()
      if (de) params.set("de", de)
      if (ate) params.set("ate", ate)
      if (modelo.trim()) params.set("modelo", modelo.trim())
      const [usoCarregado, cotaCarregada] = await Promise.all([
        consultar<Uso>(`/api/v1/assistente/uso?${params}`),
        consultar<Cota>("/api/v1/assistente/cotas"),
      ])
      setUso(usoCarregado)
      setCota(cotaCarregada)
      setHistorico(null)
      setUsuarioHistorico("")
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar o uso de IA.")
    } finally {
      setAcao(null)
    }
  }

  async function carregarHistorico(userId: string, cursor?: string) {
    setAcao("historico")
    setErro("")
    if (!cursor) {
      setHistorico(null)
      setUsuarioHistorico(userId)
    }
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
      setAcao(null)
    }
  }

  return (
    <VStack gap={5}>
      <VStack gap={2}>
        <Heading level={3}>Uso de IA</Heading>
        <Text type="supporting" color="secondary">
          Consulte chamadas, tokens e créditos do assistente por usuário e modelo. Sem datas, o período padrão é
          o mês atual até hoje. O texto das mensagens expira após 90 dias; as métricas permanecem.
        </Text>
      </VStack>

      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={4}>Filtros</Heading>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <DateInput label="Data inicial" value={de} onChange={setDe} hasClear isOptional presentation="adaptive-bottom-sheet" />
            <DateInput label="Data final" value={ate} onChange={setAte} hasClear isOptional presentation="adaptive-bottom-sheet" />
            <TextInput label="Modelo" value={modelo} onChange={setModelo} placeholder="Opcional" isOptional />
            <TextInput
              label="Filtrar usuário"
              value={buscaUsuario}
              onChange={setBuscaUsuario}
              placeholder="Nome na tabela"
              isOptional
              description={uso ? "Filtra o resultado já carregado." : undefined}
            />
          </HStack>
          <HStack gap={3} wrap="wrap" vAlign="center">
            <Button label="Consultar uso" variant="primary" onClick={() => void carregarUso()} isLoading={acao === "uso"} isDisabled={acao === "historico"} />
            {uso ? (
              <Text type="supporting" color="secondary">
                Período: {dataBrasileira(uso.periodo.de)} a {dataBrasileira(uso.periodo.ate)}
              </Text>
            ) : null}
          </HStack>
        </VStack>
      </Card>

      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}

      {cota ? (
        <Card padding={5}>
          <VStack gap={2}>
            <Heading level={4}>Créditos deste mês</Heading>
            <Text>
              {cota.usado}
              {cota.limite === null ? " usados (ilimitado)" : ` de ${cota.limite} créditos`}
              {cota.restantes !== null ? ` · restam ${cota.restantes}` : ""}
            </Text>
            <Text type="supporting" color="secondary">
              Renova em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date(cota.renovaEm))}.
              Mensagem = 1 crédito; foto de nota = 5.
            </Text>
            {cota.estado === "QUASE_NO_LIMITE" ? (
              <Banner status="warning" title="Perto do limite de créditos do assistente" collapsible={false} />
            ) : null}
            {cota.estado === "ESGOTADO" ? (
              <Banner
                status="warning"
                title="Créditos esgotados"
                description="Confirmar e desfazer no chat continuam. Veja Assinatura para mudar de plano."
                collapsible={false}
              />
            ) : null}
          </VStack>
        </Card>
      ) : null}

      {!uso ? (
        <EmptyState
          isCompact
          title="Nenhuma consulta ainda"
          description="Escolha um período, se quiser, e consulte o uso para ver chamadas, créditos e histórico."
          actions={<Button label="Consultar período padrão" variant="secondary" onClick={() => void carregarUso()} isLoading={acao === "uso"} />}
        />
      ) : (
        <ResultadoUsoAssistente
          uso={uso}
          cota={cota}
          linhas={linhas}
          buscaUsuario={buscaUsuario}
          usuariosComMensagens={usuariosComMensagens}
          nomes={nomes}
          usuarioHistorico={usuarioHistorico}
          acao={acao}
          ocupado={acao !== null}
          onHistorico={(userId) => void carregarHistorico(userId)}
        />
      )}

      {historico ? (
        <HistoricoUsoAssistente
          historico={historico}
          nome={nomes.get(usuarioHistorico) ?? usuarioHistorico}
          carregando={acao === "historico"}
          onMais={() => void carregarHistorico(usuarioHistorico, historico.proximoCursor ?? undefined)}
        />
      ) : null}
    </VStack>
  )
}
