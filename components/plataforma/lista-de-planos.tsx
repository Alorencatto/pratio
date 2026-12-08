"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { formatarReais } from "@/lib/domain/rotulos"
import { aplicarParcial } from "@/lib/http/cliente"

type Plano = {
  id: string
  codigo: string
  nome: string
  precoMensalCentavos: number
  limitePedidosMes: number | null
  limiteProdutos: number | null
  limiteMembros: number | null
  limiteCreditosAssistenteMes: number | null
  modulosIncluidos: string[]
  ativo: boolean
}

const MODULOS = [
  { value: "NUTRICAO", label: "Nutrição" },
  { value: "ENTREGAS", label: "Entregas" },
  { value: "ASSINATURAS", label: "Assinaturas" },
  { value: "ESTOQUE", label: "Estoque" },
  { value: "FINANCEIRO", label: "Financeiro" },
]

function EditorPlano({ plano, aoSalvar }: { plano: Plano; aoSalvar: (p: Plano) => void }) {
  const [nome, setNome] = useState(plano.nome)
  const [preco, setPreco] = useState(plano.precoMensalCentavos / 100)
  const [pedidos, setPedidos] = useState<number | null>(plano.limitePedidosMes)
  const [produtos, setProdutos] = useState<number | null>(plano.limiteProdutos)
  const [membros, setMembros] = useState<number | null>(plano.limiteMembros)
  const [creditos, setCreditos] = useState<number | null>(plano.limiteCreditosAssistenteMes)
  const [modulos, setModulos] = useState(plano.modulosIncluidos.join(","))
  const [ativo, setAtivo] = useState(plano.ativo ? "sim" : "nao")
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean }>()

  async function salvar() {
    setOcupado(true)
    setAviso(undefined)
    try {
      const lista = modulos.split(",").map((m) => m.trim()).filter(Boolean)
      const atualizado = await aplicarParcial<Plano>(`/api/v1/plataforma/planos/${plano.id}`, {
        nome: nome.trim(),
        precoMensalCentavos: Math.round(preco * 100),
        limitePedidosMes: pedidos,
        limiteProdutos: produtos,
        limiteMembros: membros,
        limiteCreditosAssistenteMes: creditos,
        modulosIncluidos: lista,
        ativo: ativo === "sim",
      })
      aoSalvar(atualizado)
      setAviso({ texto: "Plano atualizado.", erro: false })
    } catch (e) {
      setAviso({ texto: e instanceof Error ? e.message : "Não foi possível salvar.", erro: true })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Heading level={2}>{plano.codigo}</Heading>
          <Badge label={plano.ativo ? "Ativo" : "Inativo"} variant={plano.ativo ? "success" : "neutral"} />
          <Text color="secondary">{formatarReais(plano.precoMensalCentavos)}/mês</Text>
        </HStack>
        {aviso ? <Banner title={aviso.texto} status={aviso.erro ? "error" : "success"} collapsible={false} /> : null}
        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput label="Nome" value={nome} onChange={setNome} />
          <NumberInput label="Preço (R$)" value={preco} onChange={setPreco} min={0} step={0.01} />
          <Selector label="Ativo" value={ativo} onChange={(v) => setAtivo(v ?? ativo)} options={[{ value: "sim", label: "Sim" }, { value: "nao", label: "Não" }]} />
        </HStack>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <NumberInput label="Pedidos/mês" value={pedidos} onChange={setPedidos} isIntegerOnly hasClear min={1} />
          <NumberInput label="Produtos" value={produtos} onChange={setProdutos} isIntegerOnly hasClear min={1} />
          <NumberInput label="Membros" value={membros} onChange={setMembros} isIntegerOnly hasClear min={1} />
          <NumberInput label="Créditos assistente" value={creditos} onChange={setCreditos} isIntegerOnly hasClear min={1} />
        </HStack>
        <TextInput
          label="Módulos (códigos separados por vírgula)"
          description={MODULOS.map((m) => m.value).join(", ")}
          value={modulos}
          onChange={setModulos}
        />
        <Button label="Salvar plano" isLoading={ocupado} onClick={() => void salvar()} />
      </VStack>
    </Card>
  )
}

export function ListaDePlanos({ inicial }: { inicial: Plano[] }) {
  const [planos, setPlanos] = useState(inicial)
  return (
    <VStack gap={4}>
      <Heading level={1}>Planos</Heading>
      <Text color="secondary">Edite preço, limites e módulos. Os códigos (gratis, essencial, pro) são fixos.</Text>
      {planos.map((plano) => (
        <EditorPlano
          key={plano.id}
          plano={plano}
          aoSalvar={(atualizado) => setPlanos((lista) => lista.map((p) => p.id === atualizado.id ? atualizado : p))}
        />
      ))}
    </VStack>
  )
}
