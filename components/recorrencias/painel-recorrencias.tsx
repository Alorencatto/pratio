"use client"

import { useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Heading } from "@astryxdesign/core/Heading"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import type { ISODateString } from "@/lib/domain/datas"
import { postar } from "@/lib/http/cliente"

type DataAstryx = ComponentProps<typeof DateInput>["value"]

type Dados = {
  nome: string
  clienteId: string
  frequencia: "SEMANAL" | "QUINZENAL" | "MENSAL"
  diasSemana: number[]
  inicio: ISODateString
  fim: ISODateString | null
  tipoEntrega: "RETIRADA" | "ENTREGA"
  enderecoId: string | null
  janelaInicio: string | null
  janelaFim: string | null
  itens: { produtoId: string; quantidade: number }[]
}
type Linha = {
  id: string; cliente: string; ativa: boolean; encerrada: boolean; proxima: ISODateString | null; dados: Dados
  historico: { id: string; acao: string; data?: string; pedidoId?: string; motivo?: string; omitidos?: string[] }[]
}
const frequencias = [{ value: "SEMANAL", label: "Semanal" }, { value: "QUINZENAL", label: "Quinzenal" }, { value: "MENSAL", label: "Mensal" }]
const situacoes = [{ value: "", label: "Todas" }, { value: "ativas", label: "Ativas" }, { value: "pausadas", label: "Pausadas" }, { value: "encerradas", label: "Encerradas" }]
const ocorrencias: Record<string, string> = { GERADO: "Pedido gerado", NAO_GERADO: "Não gerado", PULAR: "Ocorrência pulada", PRAZO_EXPIRADO: "Prazo expirado", BLOQUEADO: "Geração bloqueada" }

export function PainelRecorrencias({ linhas, clientes, produtos, hoje, cliente, situacao }: {
  linhas: Linha[]
  clientes: { id: string; nome: string; enderecos: { id: string; apelido: string | null; logradouro: string; numero: string | null }[] }[]
  produtos: { id: string; nome: string }[]
  hoje: ISODateString
  cliente: string
  situacao: string
}) {
  const router = useRouter()
  const [edicao, setEdicao] = useState<{ id?: string; dados: Dados } | null>(null)
  const [confirmacao, setConfirmacao] = useState<{ id: string; acao: "pausar" | "encerrar" | "cancelar" } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  function filtrar(novoCliente: string, novaSituacao: string) {
    router.push("/recorrencias?" + new URLSearchParams({ cliente: novoCliente, situacao: novaSituacao }))
  }
  async function enviar(comando: object) {
    setOcupado(true)
    setErro("")
    try {
      await postar("/api/v1/recorrencias", comando)
      setEdicao(null)
      setConfirmacao(null)
      router.refresh()
    } catch (falha) {
      setConfirmacao(null)
      setErro(falha instanceof Error ? falha.message : "Não foi possível salvar.")
    } finally { setOcupado(false) }
  }
  function mudar(dados: Partial<Dados>) {
    setEdicao(atual => atual && { ...atual, dados: { ...atual.dados, ...dados } })
  }
  const d = edicao?.dados
  const enderecos = clientes.find(c => c.id === d?.clienteId)?.enderecos ?? []
  const opcoesClientes = clientes.map(c => ({ value: c.id, label: c.nome }))
  const opcoesProdutos = produtos.map(p => ({ value: p.id, label: p.nome }))
  function abrirNova() {
    setEdicao({ dados: {
      nome: "", clienteId: "", frequencia: "SEMANAL", diasSemana: [], inicio: hoje, fim: null,
      tipoEntrega: "RETIRADA", enderecoId: null, janelaInicio: null, janelaFim: null, itens: [{ produtoId: "", quantidade: 1 }],
    } })
  }

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={1}>Recorrências</Heading>
            <Button label="Nova recorrência" variant="primary" isDisabled={ocupado} onClick={abrirNova} />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={4}>
    {erro && <Text role="alert">{erro}</Text>}
    <HStack gap={2} wrap="wrap">
      <Selector label="Filtrar por cliente" hasSearch options={[{ value: "", label: "Todos" }, ...opcoesClientes]} value={cliente} onChange={v => filtrar(v ?? "", situacao)} />
      <Selector label="Situação" options={situacoes} value={situacao} onChange={v => filtrar(cliente, v ?? "")} />
    </HStack>
    {d && <Card><VStack gap={3}>
      <Heading level={2}>{edicao.id ? "Editar recorrência" : "Nova recorrência"}</Heading>
      <TextInput label="Nome" value={d.nome} onChange={nome => mudar({ nome })} />
      <Selector label="Cliente" hasSearch options={opcoesClientes} value={d.clienteId} onChange={clienteId => mudar({ clienteId, enderecoId: null })} />
      <Selector label="Frequência" options={frequencias} value={d.frequencia} onChange={v => mudar({ frequencia: v as Dados["frequencia"] })} />
      <HStack gap={2} wrap="wrap">
        <DateInput label="Início" value={d.inicio as DataAstryx} onChange={inicio => inicio && mudar({ inicio: inicio as ISODateString })} />
        <DateInput label="Fim opcional" hasClear value={(d.fim ?? undefined) as DataAstryx} onChange={fim => mudar({ fim: (fim as ISODateString | undefined) ?? null })} />
      </HStack>
      {d.frequencia !== "MENSAL" && <HStack gap={2} wrap="wrap">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia, i) =>
          <Button key={dia} label={dia} aria-pressed={d.diasSemana.includes(i)} variant={d.diasSemana.includes(i) ? "primary" : "secondary"}
            onClick={() => mudar({ diasSemana: d.diasSemana.includes(i) ? d.diasSemana.filter(n => n !== i) : [...d.diasSemana, i] })} />)}
      </HStack>}
      <Selector label="Modalidade" options={[{ value: "RETIRADA", label: "Retirada" }, { value: "ENTREGA", label: "Entrega" }]}
        value={d.tipoEntrega} onChange={v => mudar({ tipoEntrega: v as Dados["tipoEntrega"], enderecoId: null })} />
      {d.tipoEntrega === "ENTREGA" && <Selector label="Endereço" options={enderecos.map(e => ({ value: e.id, label: e.apelido || [e.logradouro, e.numero].filter(Boolean).join(", ") }))}
        value={d.enderecoId ?? undefined} onChange={enderecoId => mudar({ enderecoId })} />}
      <HStack gap={2} wrap="wrap">
        <TextInput label="Início da janela (HH:MM)" value={d.janelaInicio ?? ""} onChange={v => mudar({ janelaInicio: v || null })} />
        <TextInput label="Fim da janela (HH:MM)" value={d.janelaFim ?? ""} onChange={v => mudar({ janelaFim: v || null })} />
      </HStack>
      {d.itens.map((item, i) => {
        const mudarItem = (novo: Partial<typeof item>) => mudar({ itens: d.itens.map((atual, indice) => indice === i ? { ...atual, ...novo } : atual) })
        return <HStack key={i} gap={2} wrap="wrap">
          <Selector label={`Produto ${i + 1}`} options={opcoesProdutos} hasSearch value={item.produtoId} onChange={produtoId => mudarItem({ produtoId })} />
          <TextInput label={`Quantidade ${i + 1}`} value={String(item.quantidade || "")} onChange={v => mudarItem({ quantidade: Number(v) })} />
          <Button label={`Remover item ${i + 1}`} variant="secondary" isDisabled={d.itens.length < 2} onClick={() => mudar({ itens: d.itens.filter((_, indice) => indice !== i) })} />
        </HStack>
      })}
      <Button label="Adicionar produto" variant="secondary" isDisabled={d.itens.length >= 50} onClick={() => mudar({ itens: [...d.itens, { produtoId: "", quantidade: 1 }] })} />
      {edicao.id && <Text>As alterações valem apenas para ocorrências ainda não geradas.</Text>}
      <HStack gap={2}>
        <Button label="Salvar recorrência" isDisabled={ocupado} onClick={() => void enviar({ acao: "salvar", id: edicao.id, dados: d })} />
        <Button label="Fechar edição" variant="secondary" isDisabled={ocupado} onClick={() => setEdicao(null)} />
      </HStack>
    </VStack></Card>}
    {!linhas.length && !edicao ? (
      <EmptyState
        title={cliente || situacao ? "Nenhuma recorrência encontrada" : "Nenhuma recorrência cadastrada"}
        description={cliente || situacao
          ? "Tente outro cliente ou situação."
          : "Crie um plano recorrente para gerar pedidos automaticamente nos dias combinados."}
        actions={
          cliente || situacao
            ? <Button label="Limpar filtros" variant="secondary" onClick={() => filtrar("", "")} />
            : <Button label="Nova recorrência" variant="primary" onClick={abrirNova} />
        }
      />
    ) : null}
    {linhas.map(r => <Card key={r.id}><VStack gap={2}>
      <Heading level={2}>{r.dados.nome}</Heading>
      <Text>{r.cliente} · {frequencias.find(f => f.value === r.dados.frequencia)?.label} · {r.encerrada ? "Encerrada" : r.ativa ? "Ativa" : "Pausada"}</Text>
      {r.proxima && <Text>Próxima entrega em {r.proxima.split("-").reverse().join("/")}</Text>}
      {!r.encerrada && <HStack gap={2} wrap="wrap">
        <Button label="Editar" variant="secondary" isDisabled={ocupado} onClick={() => setEdicao({ id: r.id, dados: r.dados })} />
        {r.ativa
          ? <Button label="Pausar" variant="secondary" isDisabled={ocupado} onClick={() => setConfirmacao({ acao: "pausar", id: r.id })} />
          : <Button label="Retomar" variant="secondary" isDisabled={ocupado} onClick={() => void enviar({ acao: "retomar", id: r.id })} />}
        {r.ativa && r.proxima && <Button label="Pular próxima" variant="secondary" isDisabled={ocupado} onClick={() => void enviar({ acao: "pular", id: r.id, data: r.proxima })} />}
        <Button label="Encerrar" variant="secondary" isDisabled={ocupado} onClick={() => setConfirmacao({ acao: "encerrar", id: r.id })} />
        <Button label="Cancelar recorrência" variant="secondary" isDisabled={ocupado} onClick={() => setConfirmacao({ acao: "cancelar", id: r.id })} />
      </HStack>}
      {r.historico.map(h => <VStack key={h.id} gap={1}>
        <Text>{h.data?.split("-").reverse().join("/")} · {ocorrencias[h.acao]}{h.motivo ? " · " + h.motivo : ""}</Text>
        {!!h.omitidos?.length && <Text>Produtos indisponíveis: {h.omitidos.join(", ")}</Text>}
        {h.pedidoId && <Link href={"/pedidos/" + h.pedidoId}>Abrir pedido</Link>}
      </VStack>)}
    </VStack></Card>)}
    <ConfirmacaoDestrutiva aberta={Boolean(confirmacao)} aoFechar={() => setConfirmacao(null)}
      titulo="Confirmar alteração da recorrência" descricao="Os pedidos já gerados ficam disponíveis em Pedidos."
      rotuloAcao="Confirmar" carregando={ocupado} aoConfirmar={() => confirmacao ? enviar(confirmacao) : undefined} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
