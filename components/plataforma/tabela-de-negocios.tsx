"use client"

import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Selector } from "@astryxdesign/core/Selector"
import { HStack } from "@astryxdesign/core/HStack"
import { VStack } from "@astryxdesign/core/VStack"
import { useCallback } from "react"

import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import type { LinhaDeNegocio } from "@/lib/services/plataforma/negocios"

const formatadorData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" })

const ROTULO_DE_STATUS: Record<string, string> = {
  TRIAL: "Em teste",
  ATIVO: "Ativo",
  SUSPENSO: "Suspenso",
  CANCELADO: "Cancelado",
}
const ROTULO_DE_ASSINATURA: Record<string, string> = {
  TRIAL: "Em teste", CORTESIA: "Cortesia", ATIVA: "Ativa", INADIMPLENTE: "Inadimplente", CANCELADA: "Cancelada",
}

type Linha = LinhaDeNegocio & Record<string, unknown>

const colunas: TableColumn<Linha>[] = [
  { key: "nome", header: "Negócio", renderCell: (l) => <Link href={`/admin/negocios/${l.id}`}>{l.nome}</Link> },
  { key: "slug", header: "Endereço", renderCell: (l) => <Text type="code">/{l.slug}</Text> },
  { key: "dono", header: "Dono" },
  { key: "status", header: "Status", renderCell: (l) => ROTULO_DE_STATUS[l.status] ?? l.status },
  { key: "plano", header: "Plano", renderCell: (l) => l.plano ? `${l.plano[0]?.toUpperCase()}${l.plano.slice(1)}` : "—" },
  { key: "statusAssinatura", header: "Cobrança", renderCell: (l) => ROTULO_DE_ASSINATURA[l.statusAssinatura ?? ""] ?? "—" },
  { key: "cortesia", header: "Acesso", renderCell: (l) => l.cortesia ? "Cortesia" : "—" },
  { key: "criadoEm", header: "Criado em", renderCell: (l) => formatadorData.format(new Date(l.criadoEm)) },
  {
    key: "trialAteEm",
    header: "Teste até",
    renderCell: (l) => (l.trialAteEm ? formatadorData.format(new Date(l.trialAteEm)) : "—"),
  },
]

export function TabelaDeNegocios({ linhas, proximoCursor }: { linhas: LinhaDeNegocio[]; proximoCursor: string | null }) {
  const filtros = useFiltrosDaUrl()
  const status = filtros.obter("status")
  const statusAssinatura = filtros.obter("statusAssinatura")
  const chave = `${filtros.busca.trim()}|${status ?? ""}|${statusAssinatura ?? ""}`
  const montarUrl = useCallback((cursor: string | null, limite: number) => {
    const parametros = new URLSearchParams({ limite: String(limite) })
    if (filtros.busca.trim()) parametros.set("busca", filtros.busca.trim())
    if (status) parametros.set("status", status)
    if (statusAssinatura) parametros.set("statusAssinatura", statusAssinatura)
    if (cursor) parametros.set("cursor", cursor)
    return `/api/v1/plataforma/negocios?${parametros}`
  }, [filtros.busca, status, statusAssinatura])
  const paginacao = usePaginacaoPorCursor({ inicial: { itens: linhas, proximoCursor }, filtrosChave: chave, limite: 100, montarUrl })
  return <VStack gap={3}>
    <HStack gap={3} wrap="wrap" vAlign="end">
      <TextInput label="Buscar negócio" isLabelHidden placeholder="Buscar por nome, slug ou e-mail" startIcon="search" value={filtros.busca} onChange={(valor) => filtros.alterar("busca", valor)} />
      <Selector label="Status" value={status} hasClear onChange={(valor) => filtros.alterar("status", valor)} options={[{ value: "TRIAL", label: "Em teste" }, { value: "ATIVO", label: "Ativo" }, { value: "SUSPENSO", label: "Suspenso" }, { value: "CANCELADO", label: "Cancelado" }]} />
      <Selector label="Assinatura" value={statusAssinatura} hasClear onChange={(valor) => filtros.alterar("statusAssinatura", valor)} options={[{ value: "TRIAL", label: "Em teste" }, { value: "CORTESIA", label: "Cortesia" }, { value: "ATIVA", label: "Ativa" }, { value: "INADIMPLENTE", label: "Inadimplente" }, { value: "CANCELADA", label: "Cancelada" }]} />
    </HStack>
    <Table<Linha> data={paginacao.itens as Linha[]} columns={colunas} idKey="id" density="compact" hasHover emptyState={<Text>Nenhum negócio cadastrado ainda.</Text>} />
    <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de negócios" />
  </VStack>
}
