"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { OPCOES_CATEGORIA_CUSTO, ROTULO_CATEGORIA_CUSTO } from "@/lib/domain/custos-indiretos-rotulos"
import { formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, atualizar, postar } from "@/lib/http/cliente"
import type { CATEGORIAS_CUSTO_INDIRETO } from "@/lib/schemas/custo-indireto"

type Historico = { id: string; valorMensalCentavos: number; vigenteDesde: string; vigenteAte: string | null }

export function FormularioCustoIndireto({
  modo,
  inicial,
  historico = [],
  mesPadrao,
}: {
  modo: "novo" | "editar"
  inicial?: {
    id: string
    nome: string
    categoria: (typeof CATEGORIAS_CUSTO_INDIRETO)[number]
    ativo: boolean
    valorMensalCentavos: number
    vigenteDesde: string | null
  }
  historico?: Historico[]
  mesPadrao: string
}) {
  const router = useRouter()
  const [nome, setNome] = useState(inicial?.nome ?? "")
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "ENERGIA")
  const [valor, setValor] = useState(
    inicial
      ? new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(
          inicial.valorMensalCentavos / 100,
        )
      : "",
  )
  const [vigenteDesde, setVigenteDesde] = useState(inicial?.vigenteDesde ?? mesPadrao)
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar() {
    setErro(null)
    if (nome.trim().length < 2) {
      setErro("Informe o nome do custo (mínimo 2 caracteres).")
      return
    }
    if (!/^\d{4}-\d{2}-01$/.test(vigenteDesde.trim())) {
      setErro("A vigência deve ser o primeiro dia do mês no formato AAAA-MM-01.")
      return
    }
    if (!/^\d{1,7}([,.]\d{1,2})?$/.test(valor.trim())) {
      setErro("Informe um valor mensal em reais, com até duas casas decimais.")
      return
    }
    const valorMensalCentavos = Math.round(Number(valor.replace(",", ".")) * 100)
    setOcupado(true)
    try {
      if (modo === "novo") {
        await postar("/api/v1/custos-indiretos", {
          nome: nome.trim(),
          categoria,
          valorMensalCentavos,
          vigenteDesde: vigenteDesde.trim(),
          ativo,
        })
      } else if (inicial) {
        await atualizar(`/api/v1/custos-indiretos/${inicial.id}`, {
          nome: nome.trim(),
          categoria,
          ativo,
          valorMensalCentavos,
          vigenteDesde: vigenteDesde.trim(),
        })
      }
      router.push("/financeiro/custos-indiretos")
      router.refresh()
    } catch (falha) {
      if (falha instanceof ErroApi) {
        const detalhe = falha.errosDeCampo[0]?.mensagem
        setErro(detalhe ? `${falha.message} ${detalhe}` : falha.message)
      } else {
        setErro("Não foi possível salvar. Tente de novo.")
      }
      setOcupado(false)
    }
  }

  return (
    <Layout
      contentWidth={720}
      header={
        <LayoutHeader hasDivider>
          <Heading level={1}>{modo === "novo" ? "Novo custo indireto" : "Editar custo indireto"}</Heading>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={4}>
            {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
            <TextInput label="Nome" value={nome} onChange={setNome} />
            <Selector
              label="Categoria"
              value={categoria}
              onChange={(v) => setCategoria((v as typeof categoria) ?? "OUTRO")}
              options={OPCOES_CATEGORIA_CUSTO}
            />
            <TextInput label="Valor mensal (R$)" value={valor} onChange={setValor} />
            <TextInput
              label="Vigente a partir de (AAAA-MM-01)"
              value={vigenteDesde}
              onChange={setVigenteDesde}
              description="Use o primeiro dia do mês. Um valor novo encerra a vigência anterior."
            />
            {modo === "editar" ? (
              <Selector
                label="Situação"
                value={ativo ? "true" : "false"}
                onChange={(v) => setAtivo(v === "true")}
                options={[
                  { value: "true", label: "Ativo" },
                  { value: "false", label: "Inativo" },
                ]}
              />
            ) : null}
            <HStack gap={2} wrap="wrap">
              <Button label="Salvar" variant="primary" size="lg" isLoading={ocupado} onClick={() => void salvar()} />
              <Button label="Cancelar" variant="secondary" size="lg" href="/financeiro/custos-indiretos" />
            </HStack>
            {historico.length > 0 ? (
              <VStack gap={2}>
                <Heading level={2}>Histórico de valores</Heading>
                {historico.map((item) => (
                  <Text key={item.id} color="secondary">
                    {formatarReais(item.valorMensalCentavos)} · desde {item.vigenteDesde}
                    {item.vigenteAte ? ` até ${item.vigenteAte}` : " (atual)"}
                  </Text>
                ))}
              </VStack>
            ) : null}
            <Text color="secondary">
              Categorias: {Object.values(ROTULO_CATEGORIA_CUSTO).join(", ")}. Mão de obra indireta não duplica a hora
              direta do produto.
            </Text>
          </VStack>
        </LayoutContent>
      }
    />
  )
}
