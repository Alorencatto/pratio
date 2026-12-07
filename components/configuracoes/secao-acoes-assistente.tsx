"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useCallback, useEffect, useState, type ComponentProps } from "react"

import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { consultar, postar } from "@/lib/http/cliente"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

type DataAstryx = NonNullable<ComponentProps<typeof DateInput>["value"]>

type AcaoItem = {
  id: string
  tipo: string
  tipoRotulo: string
  status: string
  statusRotulo: string
  canalRotulo: string
  createdAt: string
  executadaEm: string | null
  previaTexto: string | null
  resultadoTexto: string | null
  usuario: { id: string; nome: string }
  link: { href: string; rotulo: string } | null
  podeDesfazer: boolean
  desfazerAte: string | null
} & Record<string, unknown>

type RespostaAcoes = PaginaComCursor<AcaoItem> & {
  membros: { id: string; nome: string }[]
}

function dataLocal(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso))
}

function varianteStatus(status: string): "success" | "warning" | "error" | "accent" | "neutral" {
  if (status === "EXECUTADA") return "success"
  if (status === "PENDENTE") return "warning"
  if (status === "DESFEITA" || status === "CANCELADA" || status === "EXPIRADA") return "neutral"
  if (status === "FALHOU") return "error"
  return "accent"
}

function segundosRestantes(iso: string | null) {
  if (!iso) return null
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000))
}

/** #179: ações do assistente com filtros e desfazer no painel. */
export function SecaoAcoesAssistente({ podeFiltrarMembros }: { podeFiltrarMembros: boolean }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [de, setDe] = useState<DataAstryx | undefined>()
  const [ate, setAte] = useState<DataAstryx | undefined>()
  const [tipo, setTipo] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [membros, setMembros] = useState<{ id: string; nome: string }[]>([])
  const [detalhe, setDetalhe] = useState<AcaoItem | null>(null)
  const [confirmacao, setConfirmacao] = useState<AcaoItem | null>(null)
  const [desfazendo, setDesfazendo] = useState(false)
  const [erroAcao, setErroAcao] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [, setTick] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  const chave = `${de ?? ""}|${ate ?? ""}|${tipo ?? ""}|${status ?? ""}|${userId ?? ""}`

  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const q = new URLSearchParams({ limite: String(limite) })
    if (de) q.set("de", de)
    if (ate) q.set("ate", ate)
    if (tipo) q.set("tipo", tipo)
    if (status) q.set("status", status)
    if (userId) q.set("userId", userId)
    if (cursor) q.set("cursor", cursor)
    return `/api/v1/assistente/acoes?${q}`
  }, [ate, de, status, tipo, userId])

  const paginacao = usePaginacaoPorCursor<AcaoItem>({
    inicial: { itens: [], proximoCursor: null },
    filtrosChave: chave,
    filtrosIniciais: "__aguardando__",
    limite: LIMITE_PADRAO_LISTA,
    montarUrl,
  })

  useEffect(() => {
    if (!podeFiltrarMembros || membros.length > 0) return
    void consultar<RespostaAcoes>(`/api/v1/assistente/acoes?limite=1`)
      .then((pagina) => setMembros(pagina.membros ?? []))
      .catch(() => undefined)
  }, [membros.length, podeFiltrarMembros])

  async function confirmarDesfazer() {
    if (!confirmacao) return
    setDesfazendo(true)
    setErroAcao("")
    try {
      await postar(`/api/v1/assistente/acoes/${confirmacao.id}/desfazer`)
      setMensagem("Ação desfeita.")
      setConfirmacao(null)
      setDetalhe(null)
      paginacao.recarregar()
    } catch (e) {
      setErroAcao(e instanceof Error ? e.message : "Não foi possível desfazer.")
    } finally {
      setDesfazendo(false)
    }
  }

  const colunas: TableColumn<AcaoItem>[] = [
    { key: "quando", header: "Quando", renderCell: (a) => dataLocal(a.createdAt) },
    { key: "quem", header: "Quem", renderCell: (a) => a.usuario.nome },
    { key: "canal", header: "Canal", renderCell: (a) => a.canalRotulo },
    { key: "oQue", header: "O quê", renderCell: (a) => a.tipoRotulo },
    {
      key: "situacao",
      header: "Situação",
      renderCell: (a) => (
        <HStack gap={2} vAlign="center">
          <StatusDot variant={varianteStatus(a.status)} label={a.statusRotulo} />
          <Text size="sm">{a.statusRotulo}</Text>
        </HStack>
      ),
    },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (a) => (
        <HStack gap={2} wrap="wrap">
          <Button label="Detalhe" variant="secondary" size="sm" onClick={() => setDetalhe(a)} />
          {a.link ? <Button label={a.link.rotulo} variant="ghost" size="sm" href={a.link.href} /> : null}
          {a.podeDesfazer ? (
            <Button label="Desfazer" variant="secondary" size="sm" onClick={() => setConfirmacao(a)} />
          ) : null}
        </HStack>
      ),
    },
  ]

  const resto = confirmacao ? segundosRestantes(confirmacao.desfazerAte) : null

  return (
    <VStack gap={5}>
      <VStack gap={2}>
        <Heading level={3}>Ações do assistente</Heading>
        <Text type="supporting" color="secondary">
          Veja o que o bot confirmou no chat, abra o pedido ou a lista e desfaça dentro do mesmo prazo de
          cinco minutos.
        </Text>
      </VStack>

      {erroAcao ? <Banner status="error" title={erroAcao} collapsible={false} /> : null}
      {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}
      {paginacao.erro ? <Banner status="error" title={paginacao.erro} collapsible={false} /> : null}

      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={4}>Filtros</Heading>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <DateInput label="Data inicial" value={de} onChange={setDe} hasClear isOptional presentation="adaptive-bottom-sheet" />
            <DateInput label="Data final" value={ate} onChange={setAte} hasClear isOptional presentation="adaptive-bottom-sheet" />
            <Selector
              label="Tipo"
              placeholder="Todos"
              hasClear
              value={tipo}
              onChange={setTipo}
              options={[
                { value: "PEDIDO_MUDAR_STATUS", label: "Status do pedido" },
                { value: "PEDIDO_REGISTRAR_PAGAMENTO", label: "Pagamento" },
                { value: "LISTA_MARCAR_COMPRADO", label: "Lista de compras" },
                { value: "COMPRA_REGISTRAR", label: "Compra" },
              ]}
            />
            <Selector
              label="Situação"
              placeholder="Todas"
              hasClear
              value={status}
              onChange={setStatus}
              options={[
                { value: "EXECUTADA", label: "Confirmada" },
                { value: "PENDENTE", label: "Pendente" },
                { value: "DESFEITA", label: "Desfeita" },
                { value: "CANCELADA", label: "Cancelada" },
                { value: "EXPIRADA", label: "Expirada" },
                { value: "FALHOU", label: "Falhou" },
              ]}
            />
            {podeFiltrarMembros ? (
              <Selector
                label="Membro"
                placeholder="Todos"
                hasClear
                value={userId}
                onChange={setUserId}
                options={membros.map((m) => ({ value: m.id, label: m.nome }))}
              />
            ) : null}
          </HStack>
        </VStack>
      </Card>

      {detalhe ? (
        <Card padding={5}>
          <VStack gap={3}>
            <HStack gap={3} hAlign="between" wrap="wrap" vAlign="center">
              <Heading level={4}>Detalhe</Heading>
              <Button label="Fechar" variant="ghost" size="sm" onClick={() => setDetalhe(null)} />
            </HStack>
            <Text>{detalhe.tipoRotulo} · {detalhe.usuario.nome} · {dataLocal(detalhe.createdAt)}</Text>
            <HStack gap={2} vAlign="center">
              <StatusDot variant={varianteStatus(detalhe.status)} label={detalhe.statusRotulo} />
              <Text size="sm">{detalhe.statusRotulo}</Text>
            </HStack>
            {detalhe.previaTexto ? (
              <VStack gap={1}>
                <Text weight="semibold">Prévia</Text>
                <Text color="secondary">{detalhe.previaTexto}</Text>
              </VStack>
            ) : null}
            {detalhe.resultadoTexto ? (
              <VStack gap={1}>
                <Text weight="semibold">Resultado</Text>
                <Text color="secondary">{detalhe.resultadoTexto}</Text>
              </VStack>
            ) : null}
            <HStack gap={2} wrap="wrap">
              {detalhe.link ? <Button label={detalhe.link.rotulo} variant="secondary" href={detalhe.link.href} /> : null}
              {detalhe.podeDesfazer ? (
                <Button label="Desfazer" variant="secondary" onClick={() => setConfirmacao(detalhe)} />
              ) : null}
            </HStack>
          </VStack>
        </Card>
      ) : null}

      {paginacao.itens.length === 0 && !paginacao.carregando ? (
        <EmptyState
          title="Nenhuma ação neste filtro"
          description="Quando o bot confirmar algo no chat, a ação aparece aqui."
        />
      ) : celular ? (
        <VStack gap={3}>
          {paginacao.itens.map((acao) => (
            <CartaoDeLista
              key={acao.id}
              titulo={acao.tipoRotulo}
              subtitulo={`${acao.usuario.nome} · ${acao.canalRotulo} · ${dataLocal(acao.createdAt)}`}
              descricao={acao.resultadoTexto ?? acao.previaTexto ?? undefined}
              status={{ label: acao.statusRotulo, variant: varianteStatus(acao.status) }}
              acoes={[
                { id: "detalhe", label: "Detalhe", onClick: () => setDetalhe(acao) },
                ...(acao.podeDesfazer
                  ? [{ id: "desfazer", label: "Desfazer", onClick: () => setConfirmacao(acao), isDestructive: true }]
                  : []),
              ]}
              href={acao.link?.href}
            />
          ))}
        </VStack>
      ) : (
        <Table data={paginacao.itens} columns={colunas} idKey="id" hasHover />
      )}

      <PaginacaoDeLista
        paginaAtual={paginacao.paginaAtual}
        temAnterior={paginacao.temAnterior}
        temProxima={paginacao.temProxima}
        aoMudarPagina={paginacao.irParaPagina}
        desabilitada={paginacao.carregando}
        rotulo="ações"
      />

      <ConfirmacaoDestrutiva
        aberta={Boolean(confirmacao)}
        aoFechar={() => setConfirmacao(null)}
        titulo="Desfazer esta ação?"
        descricao={
          confirmacao
            ? `A alteração feita pelo assistente será revertida.${resto !== null ? ` Restam cerca de ${Math.floor(resto / 60)} min ${resto % 60} s.` : ""}`
            : ""
        }
        rotuloAcao="Desfazer"
        aoConfirmar={() => void confirmarDesfazer()}
        carregando={desfazendo}
      />
    </VStack>
  )
}
