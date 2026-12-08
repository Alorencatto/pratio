"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { consultar } from "@/lib/http/cliente"
import type { obterConsumoCreditosDoNegocio } from "@/lib/services/plataforma/creditos-do-negocio"

type Creditos = Awaited<ReturnType<typeof obterConsumoCreditosDoNegocio>>
type Linha = Creditos["itens"][number] & Record<string, unknown>

const ROTULO_TIPO: Record<string, string> = {
  MENSAGEM: "Mensagem",
  FOTO_NOTA: "Foto de nota",
}

const ROTULO_ESTADO: Record<string, { label: string; variant: "success" | "warning" | "error" | "neutral" | "info" }> = {
  OK: { label: "Normal", variant: "success" },
  QUASE_NO_LIMITE: { label: "Aviso", variant: "warning" },
  ESGOTADO: { label: "Esgotado", variant: "error" },
  ILIMITADO: { label: "Ilimitado", variant: "neutral" },
}

const formatador = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })

const colunas: TableColumn<Linha>[] = [
  {
    key: "criadoEm",
    header: "Quando",
    renderCell: (l) => formatador.format(new Date(l.criadoEm)),
  },
  {
    key: "tipo",
    header: "Tipo",
    renderCell: (l) => ROTULO_TIPO[l.tipo] ?? l.tipo,
  },
  {
    key: "creditos",
    header: "Créditos",
    renderCell: (l) => String(l.creditos),
  },
  {
    key: "autor",
    header: "Usuário",
    renderCell: (l) => l.autorNome ? `${l.autorNome}` : l.autor,
  },
  {
    key: "trecho",
    header: "Trecho",
    renderCell: (l) => l.trecho ? <Text type="supporting" maxLines={2}>{l.trecho}</Text> : "—",
  },
]

export function ConsumoCreditosNegocio({ tenantId, inicial }: { tenantId: string; inicial: Creditos }) {
  const [dados, setDados] = useState(inicial)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState("")
  const estado = ROTULO_ESTADO[dados.estado] ?? { label: dados.estado, variant: "neutral" as const }
  const disponivel = dados.limite === null
    ? "Ilimitado"
    : `${dados.usado} de ${dados.limite} (restam ${dados.restantes})`

  async function carregarMais() {
    if (!dados.proximoCursor) return
    setCarregando(true)
    setErro("")
    try {
      const params = new URLSearchParams({ limite: "30", cursor: dados.proximoCursor })
      const pagina = await consultar<Creditos>(`/api/v1/plataforma/negocios/${tenantId}/creditos?${params}`)
      setDados((atual) => ({
        ...pagina,
        itens: [...atual.itens, ...pagina.itens],
      }))
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os créditos.")
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Heading level={2}>Créditos do assistente</Heading>
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Badge label={estado.label} variant={estado.variant} />
          <Text>{disponivel}</Text>
        </HStack>
        <Text color="secondary">
          Mês {dados.mesReferencia}
          {dados.plano ? ` · plano ${dados.plano.nome}` : ""}
          {dados.limitePlano !== null ? ` · cota do plano ${dados.limitePlano}` : " · cota ilimitada no plano"}
          {dados.extrasMes > 0 ? ` · +${dados.extrasMes} extras` : ""}
          {` · renova em ${formatador.format(new Date(dados.renovaEm))}`}
        </Text>
        {dados.porTipo.length > 0 ? (
          <HStack gap={2} wrap="wrap">
            {dados.porTipo.map((linha) => (
              <Badge
                key={linha.tipo}
                label={`${ROTULO_TIPO[linha.tipo] ?? linha.tipo}: ${linha.quantidade} · ${linha.creditos} créd.`}
                variant="info"
              />
            ))}
          </HStack>
        ) : null}
        {erro ? <Text color="secondary">{erro}</Text> : null}
        {dados.itens.length === 0 ? (
          <Text color="secondary">Nenhum consumo de crédito neste mês.</Text>
        ) : (
          <Table<Linha> data={dados.itens as Linha[]} columns={colunas} idKey="id" density="compact" hasHover />
        )}
        {dados.proximoCursor ? (
          <Button label="Carregar mais" variant="secondary" isLoading={carregando} onClick={() => void carregarMais()} />
        ) : null}
      </VStack>
    </Card>
  )
}
