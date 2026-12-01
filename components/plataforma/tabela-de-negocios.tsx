"use client"

import { DropdownMenu } from "@astryxdesign/core/DropdownMenu"
import { HStack } from "@astryxdesign/core/HStack"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import type { LinhaDeNegocio } from "@/lib/services/plataforma/negocios"

import { DialogoAcoesNegocio, type TipoAcaoNegocio } from "./dialogo-acoes-negocio"
import { DialogoConvidarPiloto } from "./dialogo-convidar-piloto"

const formatadorData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" })

const ROTULO_DE_STATUS: Record<string, string> = {
  TRIAL: "Em teste",
  ATIVO: "Ativo",
  SUSPENSO: "Suspenso",
  CANCELADO: "Cancelado",
}

const ROTULO_ASSINATURA: Record<string, string> = {
  CORTESIA: "Cortesia",
  TRIAL: "Em teste",
  ATIVA: "Ativa",
  INADIMPLENTE: "Inadimplente",
  CANCELADA: "Cancelada",
}

type Linha = LinhaDeNegocio & Record<string, unknown>

export function TabelaDeNegocios({ linhas }: { linhas: LinhaDeNegocio[] }) {
  const router = useRouter()
  const [selecionado, setSelecionado] = useState<LinhaDeNegocio | null>(null)
  const [acao, setAcao] = useState<TipoAcaoNegocio>(null)

  function abrirAcao(linha: LinhaDeNegocio, proxima: TipoAcaoNegocio) {
    setSelecionado(linha)
    setAcao(proxima)
  }

  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Negócio" },
    { key: "slug", header: "Endereço", renderCell: (l) => <Text type="code">/{l.slug}</Text> },
    { key: "status", header: "Status", renderCell: (l) => ROTULO_DE_STATUS[l.status] ?? l.status },
    {
      key: "assinaturaStatus",
      header: "Assinatura",
      renderCell: (l) =>
        l.assinaturaStatus ? `${ROTULO_ASSINATURA[l.assinaturaStatus] ?? l.assinaturaStatus}${l.planoNome ? ` (${l.planoNome})` : ""}` : "—",
    },
    {
      key: "pedidosTotal",
      header: "Pedidos / Produtos",
      renderCell: (l) => `${l.pedidosTotal} / ${l.produtosAtivos}`,
    },
    { key: "criadoEm", header: "Criado em", renderCell: (l) => formatadorData.format(new Date(l.criadoEm)) },
    {
      key: "acoes",
      header: "Ações",
      renderCell: (l) => (
        <DropdownMenu
          button={{ label: "Operar", variant: "secondary", size: "sm" }}
          alignment="end"
          items={[
            { id: "imp", label: "Entrar como suporte", onClick: () => abrirAcao(l, "impersonar") },
            { id: "status", label: "Alterar status", onClick: () => abrirAcao(l, "status") },
            { id: "pix", label: "Registrar Pix do piloto", onClick: () => abrirAcao(l, "pix") },
          ]}
        />
      ),
    },
  ]

  return (
    <VStack gap={3}>
      <HStack hAlign="end">
        <DialogoConvidarPiloto onCriado={() => router.refresh()} />
      </HStack>
      <Table<Linha>
        data={linhas as Linha[]}
        columns={colunas}
        idKey="id"
        density="compact"
        emptyState={<Text>Nenhum negócio cadastrado ainda.</Text>}
      />
      <DialogoAcoesNegocio
        key={`${selecionado?.id ?? ""}:${acao ?? ""}`}
        negocio={selecionado}
        acao={acao}
        onFechar={() => {
          setAcao(null)
          setSelecionado(null)
        }}
        onConcluido={() => router.refresh()}
      />
    </VStack>
  )
}
