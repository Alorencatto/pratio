"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRef, useState } from "react"

import { consultar, postar } from "@/lib/http/cliente"
import type { obterConsumoCreditosDoNegocio } from "@/lib/services/plataforma/creditos-do-negocio"
import type { obterNegocioPlataforma } from "@/lib/services/plataforma/negocios"

type Creditos = Awaited<ReturnType<typeof obterConsumoCreditosDoNegocio>>
type Detalhe = Awaited<ReturnType<typeof obterNegocioPlataforma>>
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

export function ConsumoCreditosNegocio({
  tenantId,
  inicial,
  aoAtualizar,
}: {
  tenantId: string
  inicial: Creditos
  aoAtualizar?: (detalhe: Detalhe) => void
}) {
  const [dados, setDados] = useState(inicial)
  const [carregando, setCarregando] = useState(false)
  const [concedendo, setConcedendo] = useState(false)
  const [quantidade, setQuantidade] = useState<number | null>(null)
  const quantidadeRef = useRef<number | null>(null)
  const [motivo, setMotivo] = useState("")
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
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

  async function conceder() {
    const qtd = quantidadeRef.current ?? quantidade
    if (!Number.isInteger(qtd) || !qtd || qtd < 1) {
      setErro("Informe uma quantidade inteira de créditos.")
      return
    }
    if (motivo.trim().length < 5) {
      setErro("Informe um motivo com pelo menos 5 caracteres.")
      return
    }
    setConcedendo(true)
    setErro("")
    setAviso("")
    try {
      await postar(`/api/v1/plataforma/negocios/${tenantId}/creditos-assistente`, {
        quantidade: qtd,
        motivo: motivo.trim(),
      })
      const [creditosAtualizados, detalhe] = await Promise.all([
        consultar<Creditos>(`/api/v1/plataforma/negocios/${tenantId}/creditos?limite=30`),
        aoAtualizar ? consultar<Detalhe>(`/api/v1/plataforma/negocios/${tenantId}`) : Promise.resolve(null),
      ])
      setDados(creditosAtualizados)
      if (detalhe) aoAtualizar?.(detalhe)
      setQuantidade(null)
      quantidadeRef.current = null
      setMotivo("")
      setAviso(`${qtd} crédito${qtd === 1 ? "" : "s"} concedido${qtd === 1 ? "" : "s"} neste mês.`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível conceder os créditos.")
    } finally {
      setConcedendo(false)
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

        <VStack gap={2}>
          <Heading level={3}>Conceder créditos extras</Heading>
          <Text color="secondary" type="supporting">
            Soma à cota do plano só neste mês civil do negócio. Fica registrado na auditoria.
          </Text>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <NumberInput
              label="Quantidade"
              value={quantidade}
              onChange={(valor) => {
                quantidadeRef.current = valor
                setQuantidade(valor)
              }}
              isIntegerOnly
              hasClear
              min={1}
              max={100_000}
            />
            <TextInput
              label="Motivo"
              value={motivo}
              onChange={setMotivo}
              placeholder="Ex.: ajuste de suporte, campanha"
            />
            <Button
              label="Conceder créditos"
              variant="secondary"
              isLoading={concedendo}
              isDisabled={concedendo || carregando}
              onClick={() => void conceder()}
            />
          </HStack>
        </VStack>

        {aviso ? <Banner title={aviso} status="success" collapsible={false} /> : null}
        {erro ? <Banner title={erro} status="error" collapsible={false} /> : null}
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
