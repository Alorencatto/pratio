"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { formatarReais } from "@/lib/domain/rotulos"
import { aplicarParcial } from "@/lib/http/cliente"
import type { PlanoSaasLinha } from "@/lib/services/plataforma/planos"

const MODULOS = [
  { value: "NUTRICAO", label: "Nutrição" },
  { value: "ENTREGAS", label: "Entregas" },
  { value: "ASSINATURAS", label: "Assinaturas de cliente" },
  { value: "ESTOQUE", label: "Estoque" },
  { value: "FINANCEIRO", label: "Financeiro" },
] as const

type Linha = PlanoSaasLinha & Record<string, unknown>

function textoLimite(valor: number | null) {
  return valor === null ? "Ilimitado" : String(valor)
}

const COLUNAS: TableColumn<Linha>[] = [
  { key: "nome", header: "Plano", renderCell: (p) => `${p.nome} (${p.codigo})` },
  { key: "precoMensalCentavos", header: "Preço/mês", renderCell: (p) => formatarReais(p.precoMensalCentavos) },
  { key: "limitePedidosMes", header: "Pedidos", renderCell: (p) => textoLimite(p.limitePedidosMes) },
  { key: "limiteProdutos", header: "Produtos", renderCell: (p) => textoLimite(p.limiteProdutos) },
  { key: "limiteMembros", header: "Membros", renderCell: (p) => textoLimite(p.limiteMembros) },
  { key: "limiteCreditosAssistenteMes", header: "Créditos bot", renderCell: (p) => textoLimite(p.limiteCreditosAssistenteMes) },
  { key: "negocios", header: "Negócios" },
  { key: "ativo", header: "Ativo", renderCell: (p) => (p.ativo ? "Sim" : "Não") },
]

function reaisDeCentavos(centavos: number) {
  return (centavos / 100).toFixed(2).replace(".", ",")
}

function centavosDeReais(texto: string) {
  const limpo = texto.trim().replace(/\./g, "").replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) throw new Error("Informe o preço em reais, com até duas casas.")
  return Math.round(Number(limpo) * 100)
}

function FormularioDoPlano({
  plano,
  planos,
  onTrocarCodigo,
}: {
  plano: PlanoSaasLinha
  planos: PlanoSaasLinha[]
  onTrocarCodigo: (codigo: string) => void
}) {
  const router = useRouter()
  const [nome, setNome] = useState(plano.nome)
  const [preco, setPreco] = useState(reaisDeCentavos(plano.precoMensalCentavos))
  const [pedidos, setPedidos] = useState<number | null>(plano.limitePedidosMes)
  const [produtos, setProdutos] = useState<number | null>(plano.limiteProdutos)
  const [membros, setMembros] = useState<number | null>(plano.limiteMembros)
  const [creditos, setCreditos] = useState<number | null>(plano.limiteCreditosAssistenteMes)
  const [pedidosIlimitado, setPedidosIlimitado] = useState(plano.limitePedidosMes === null)
  const [produtosIlimitado, setProdutosIlimitado] = useState(plano.limiteProdutos === null)
  const [membrosIlimitado, setMembrosIlimitado] = useState(plano.limiteMembros === null)
  const [creditosIlimitado, setCreditosIlimitado] = useState(plano.limiteCreditosAssistenteMes === null)
  const [modulos, setModulos] = useState<string[]>(plano.modulosIncluidos)
  const [ativo, setAtivo] = useState(plano.ativo)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean }>()

  function alternarModulo(valor: string, ligado: boolean) {
    setModulos((atuais) => ligado ? [...new Set([...atuais, valor])] : atuais.filter((m) => m !== valor))
  }

  async function salvar() {
    setOcupado(true)
    setAviso(undefined)
    try {
      await aplicarParcial(`/api/v1/plataforma/planos/${plano.codigo}`, {
        nome: nome.trim(),
        precoMensalCentavos: centavosDeReais(preco),
        limitePedidosMes: pedidosIlimitado ? null : (pedidos ?? 0),
        limiteProdutos: produtosIlimitado ? null : (produtos ?? 0),
        limiteMembros: membrosIlimitado ? null : (membros ?? 0),
        limiteCreditosAssistenteMes: creditosIlimitado ? null : (creditos ?? 0),
        modulosIncluidos: modulos,
        ativo,
      })
      setAviso({ texto: "Plano atualizado. Negócios neste plano passam a usar os novos limites.", erro: false })
      router.refresh()
    } catch (erro) {
      setAviso({ texto: erro instanceof Error ? erro.message : "Não foi possível salvar o plano.", erro: true })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3}>
      {aviso ? <Banner title={aviso.texto} status={aviso.erro ? "error" : "success"} collapsible={false} /> : null}
      <Selector
        label="Plano para editar"
        value={plano.codigo}
        onChange={(v) => v && onTrocarCodigo(v)}
        options={planos.map((p) => ({ value: p.codigo, label: `${p.nome} (${p.codigo})` }))}
      />
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label="Nome" value={nome} onChange={setNome} />
        <TextInput label="Preço mensal (R$)" inputMode="decimal" value={preco} onChange={setPreco} />
        <Switch label="Plano ativo" value={ativo} onChange={setAtivo} />
      </HStack>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <NumberInput label="Pedidos/mês" value={pedidos} onChange={setPedidos} isDisabled={pedidosIlimitado} min={0} isIntegerOnly />
        <Switch label="Pedidos ilimitados" value={pedidosIlimitado} onChange={setPedidosIlimitado} />
        <NumberInput label="Produtos" value={produtos} onChange={setProdutos} isDisabled={produtosIlimitado} min={0} isIntegerOnly />
        <Switch label="Produtos ilimitados" value={produtosIlimitado} onChange={setProdutosIlimitado} />
      </HStack>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <NumberInput label="Membros" value={membros} onChange={setMembros} isDisabled={membrosIlimitado} min={0} isIntegerOnly />
        <Switch label="Membros ilimitados" value={membrosIlimitado} onChange={setMembrosIlimitado} />
        <NumberInput label="Créditos do assistente/mês" value={creditos} onChange={setCreditos} isDisabled={creditosIlimitado} min={0} isIntegerOnly />
        <Switch label="Créditos ilimitados" value={creditosIlimitado} onChange={setCreditosIlimitado} />
      </HStack>
      <VStack gap={2}>
        <Text>Módulos incluídos</Text>
        <HStack gap={3} wrap="wrap">
          {MODULOS.map((m) => (
            <Switch
              key={m.value}
              label={m.label}
              value={modulos.includes(m.value)}
              onChange={(ligado) => alternarModulo(m.value, ligado)}
            />
          ))}
        </HStack>
      </VStack>
      <HStack>
        <Button label="Salvar plano" variant="primary" isDisabled={ocupado || !nome.trim()} isLoading={ocupado} onClick={() => void salvar()} />
      </HStack>
    </VStack>
  )
}

/** RF-010: catálogo de planos editável no admin. */
export function PainelDePlanos({ planos }: { planos: PlanoSaasLinha[] }) {
  const [codigo, setCodigo] = useState(planos[0]?.codigo ?? "")
  const selecionado = planos.find((p) => p.codigo === codigo) ?? planos[0]

  return (
    <VStack gap={4}>
      <Heading level={2}>Planos SaaS</Heading>
      <Text color="secondary">
        Limites e módulos do catálogo. Alterações valem na hora para todos os negócios do plano.
        Rodar o seed de novo sobrescreve estes valores pelos defaults de código.
      </Text>
      <Table data={planos as Linha[]} columns={COLUNAS} idKey="id" density="compact" emptyState={<Text>Nenhum plano cadastrado.</Text>} />
      {selecionado ? (
        <FormularioDoPlano
          key={`${selecionado.codigo}-${selecionado.precoMensalCentavos}-${selecionado.limiteCreditosAssistenteMes}-${selecionado.negocios}`}
          plano={selecionado}
          planos={planos}
          onTrocarCodigo={setCodigo}
        />
      ) : null}
    </VStack>
  )
}
