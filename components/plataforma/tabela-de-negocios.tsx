"use client"

import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"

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
  { key: "nome", header: "Negócio" },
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

export function TabelaDeNegocios({ linhas }: { linhas: LinhaDeNegocio[] }) {
  return (
    <Table<Linha>
      data={linhas as Linha[]}
      columns={colunas}
      idKey="id"
      density="compact"
      emptyState={<Text>Nenhum negócio cadastrado ainda.</Text>}
    />
  )
}
