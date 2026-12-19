"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Heading } from "@astryxdesign/core/Heading"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { dadosNovos, FormularioRecorrencia, type DadosRecorrencia } from "@/components/recorrencias/formulario-recorrencia"
import { HistoricoRecorrencia, type EventoRecorrencia } from "@/components/recorrencias/historico-recorrencia"
import type { ISODateString } from "@/lib/domain/datas"
import { ErroApi, postar } from "@/lib/http/cliente"

export type LinhaRecorrencia = {
  id: string
  cliente: string
  ativa: boolean
  encerrada: boolean
  proxima: ISODateString | null
  prazoCriacao: string | null
  ultimoResultado: string | null
  dados: DadosRecorrencia
  historico: EventoRecorrencia[]
}

type LinhaTabela = LinhaRecorrencia & Record<string, unknown>
const frequencias = [{ value: "SEMANAL", label: "Semanal" }, { value: "QUINZENAL", label: "Quinzenal" }, { value: "MENSAL", label: "Mensal" }]
const situacoes = [{ value: "", label: "Todas" }, { value: "ativas", label: "Ativas" }, { value: "pausadas", label: "Pausadas" }, { value: "encerradas", label: "Encerradas" }]

function situacaoDaLinha(linha: LinhaRecorrencia) {
  return linha.encerrada ? "Encerrada" : linha.ativa ? "Ativa" : "Pausada"
}

function mensagemDeFalha(falha: unknown) {
  if (falha instanceof ErroApi && falha.message && falha.code !== "ERRO_INTERNO") return falha.message
  return "Não foi possível salvar a recorrência. Confira os dados e tente de novo."
}

export function PainelRecorrencias({ linhas, clientes, produtos, hoje, cliente, situacao, cron }: {
  linhas: LinhaRecorrencia[]
  clientes: { id: string; nome: string; enderecos: { id: string; apelido: string | null; logradouro: string; numero: string | null }[] }[]
  produtos: { id: string; nome: string }[]
  hoje: ISODateString
  cliente: string
  situacao: string
  cron: string
}) {
  const router = useRouter()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [edicao, setEdicao] = useState<{ id?: string; dados: DadosRecorrencia } | null>(null)
  const [confirmacao, setConfirmacao] = useState<{ id: string; acao: "pausar" | "encerrar" | "cancelar" } | null>(null)
  const [historicoId, setHistoricoId] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [ultimoComando, setUltimoComando] = useState<object | null>(null)

  function filtrar(novoCliente: string, novaSituacao: string) {
    router.push("/recorrencias?" + new URLSearchParams({ cliente: novoCliente, situacao: novaSituacao }))
  }

  async function enviar(comando: object) {
    setOcupado(true)
    setErro("")
    setUltimoComando(comando)
    try {
      const resposta = await postar<{ id: string; aviso: string | null }>("/api/v1/recorrencias", comando)
      setEdicao(null)
      setConfirmacao(null)
      setAviso(resposta.aviso ?? "")
      router.refresh()
    } catch (falha) {
      setConfirmacao(null)
      setErro(mensagemDeFalha(falha))
    } finally { setOcupado(false) }
  }

  function abrirNova() { setEdicao({ dados: dadosNovos(hoje) }) }

  const colunas: TableColumn<LinhaTabela>[] = [
    { key: "nome", header: "Nome", renderCell: (r) => r.dados.nome },
    { key: "cliente", header: "Cliente", renderCell: (r) => r.cliente },
    { key: "proxima", header: "Próxima entrega", renderCell: (r) => r.proxima ? r.proxima.split("-").reverse().join("/") : "—" },
    { key: "prazo", header: "Prazo de criação", renderCell: (r) => r.prazoCriacao ?? "—" },
    { key: "ultimo", header: "Último resultado", renderCell: (r) => r.ultimoResultado ?? "—" },
    { key: "situacao", header: "Situação", renderCell: (r) => situacaoDaLinha(r) },
    { key: "acoes", header: "Ações", renderCell: (r) => <AcoesDaLinha linha={r} ocupado={ocupado} aoEditar={() => setEdicao({ id: r.id, dados: r.dados })} aoEnviar={enviar} aoConfirmar={setConfirmacao} aoHistorico={() => setHistoricoId(r.id)} /> },
  ]

  const historicoAberto = linhas.find(l => l.id === historicoId)

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>Recorrências</Heading>
              <Text color="secondary">{cron}</Text>
            </VStack>
            <Button label="Nova recorrência" variant="primary" isDisabled={ocupado} onClick={abrirNova} />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={4}>
            {erro ? <Banner status="error" title={erro} collapsible={false} endContent={ultimoComando ? <Button label="Tentar de novo" variant="secondary" onClick={() => void enviar(ultimoComando)} /> : undefined} /> : null}
            {aviso ? <Banner status="warning" title={aviso} collapsible={false} /> : null}
            <HStack gap={2} wrap="wrap">
              <Selector label="Filtrar por cliente" hasSearch options={[{ value: "", label: "Todos" }, ...clientes.map(c => ({ value: c.id, label: c.nome }))]} value={cliente} onChange={v => filtrar(v ?? "", situacao)} />
              <Selector label="Situação" options={situacoes} value={situacao} onChange={v => filtrar(cliente, v ?? "")} />
            </HStack>
            {edicao && <FormularioRecorrencia edicao={edicao} clientes={clientes} produtos={produtos} ocupado={ocupado}
              aoMudar={parcial => setEdicao(atual => atual && { ...atual, dados: { ...atual.dados, ...parcial } })}
              aoSalvar={() => void enviar({ acao: "salvar", id: edicao.id, dados: edicao.dados })}
              aoFechar={() => setEdicao(null)} />}
            {!linhas.length && !edicao ? (
              <EmptyState
                title={cliente || situacao ? "Nenhuma recorrência encontrada" : "Nenhuma recorrência cadastrada"}
                description={cliente || situacao
                  ? "Tente outro cliente ou situação."
                  : "O pedido nasce pendente, automaticamente, até 24 horas antes do prazo de corte da entrega."}
                actions={cliente || situacao
                  ? <Button label="Limpar filtros" variant="secondary" onClick={() => filtrar("", "")} />
                  : <Button label="Nova recorrência" variant="primary" onClick={abrirNova} />}
              />
            ) : null}
            {linhas.length > 0 && celular ? (
              <VStack gap={3}>
                {linhas.map(r => (
                  <VStack key={r.id} gap={2}>
                    <CartaoDeLista
                      titulo={r.dados.nome}
                      subtitulo={`${r.cliente} · ${frequencias.find(f => f.value === r.dados.frequencia)?.label} · ${situacaoDaLinha(r)}`}
                      descricao={[r.proxima ? `Próxima entrega em ${r.proxima.split("-").reverse().join("/")}` : null, r.prazoCriacao, r.ultimoResultado].filter(Boolean).join(" · ")}
                    />
                    <AcoesDaLinha linha={r} ocupado={ocupado} aoEditar={() => setEdicao({ id: r.id, dados: r.dados })} aoEnviar={enviar} aoConfirmar={setConfirmacao} aoHistorico={() => setHistoricoId(historicoId === r.id ? null : r.id)} />
                    <HistoricoRecorrencia eventos={r.historico} />
                  </VStack>
                ))}
              </VStack>
            ) : null}
            {linhas.length > 0 && !celular ? <Table data={linhas as LinhaTabela[]} columns={colunas} idKey="id" /> : null}
            {historicoAberto && !celular ? (
              <VStack gap={2}>
                <Heading level={2}>Histórico de {historicoAberto.dados.nome}</Heading>
                <HistoricoRecorrencia eventos={historicoAberto.historico} />
              </VStack>
            ) : null}
            <ConfirmacaoDestrutiva aberta={Boolean(confirmacao)} aoFechar={() => setConfirmacao(null)}
              titulo="Confirmar alteração da recorrência" descricao="Os pedidos já gerados ficam disponíveis em Pedidos."
              rotuloAcao="Confirmar" carregando={ocupado} aoConfirmar={() => confirmacao ? enviar(confirmacao) : undefined} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}

function AcoesDaLinha({ linha, ocupado, aoEditar, aoEnviar, aoConfirmar, aoHistorico }: {
  linha: LinhaRecorrencia
  ocupado: boolean
  aoEditar: () => void
  aoEnviar: (comando: object) => Promise<void>
  aoConfirmar: (valor: { id: string; acao: "pausar" | "encerrar" | "cancelar" }) => void
  aoHistorico: () => void
}) {
  return (
    <HStack gap={2} wrap="wrap">
      <Button label="Histórico" variant="secondary" size="sm" onClick={aoHistorico} />
      {!linha.encerrada && <>
        <Button label="Editar" variant="secondary" size="sm" isDisabled={ocupado} onClick={aoEditar} />
        {linha.ativa
          ? <Button label="Pausar" variant="secondary" size="sm" isDisabled={ocupado} onClick={() => aoConfirmar({ acao: "pausar", id: linha.id })} />
          : <Button label="Retomar" variant="secondary" size="sm" isDisabled={ocupado} onClick={() => void aoEnviar({ acao: "retomar", id: linha.id })} />}
        {linha.ativa && linha.proxima && <Button label="Pular próxima" variant="secondary" size="sm" isDisabled={ocupado} onClick={() => void aoEnviar({ acao: "pular", id: linha.id, data: linha.proxima })} />}
        <Button label="Encerrar" variant="secondary" size="sm" isDisabled={ocupado} onClick={() => aoConfirmar({ acao: "encerrar", id: linha.id })} />
        <Button label="Cancelar" variant="secondary" size="sm" isDisabled={ocupado} onClick={() => aoConfirmar({ acao: "cancelar", id: linha.id })} />
      </>}
    </HStack>
  )
}