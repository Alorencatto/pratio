"use client"

import { converterMedidaCaseira } from "@/lib/domain/insumos-avancados"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Layout, LayoutContent, LayoutHeader, LayoutPanel } from "@astryxdesign/core/Layout"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ResumoFixo } from "@/components/comuns/resumo-fixo"
import { atualizar, postar } from "@/lib/http/cliente"
import type { CalculoNutricionalProduto, ExplicacaoNutricional } from "@/components/produtos/resumo-nutricional-produto"
import { ResumoNutricionalProduto } from "@/components/produtos/resumo-nutricional-produto"
import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"
type UnidadeDigitada = Unidade | "XICARA" | "COLHER"
interface Insumo {
  xicaraNaBase?: number | null
  colherNaBase?: number | null
  id: string
  nome: string
  tipo: string
  unidadeBase: "G" | "ML" | "UN"
}
interface Item {
  insumoId: string | null
  subReceitaId: string | null
  quantidade: number
  unidade: Unidade
  quantidadeEhBruta: boolean
  ordem: number
}
interface Receita {
  nome: string
  descricao?: string
  modoPreparo?: string
  rendimentoQtde: number
  rendimentoUnidade: Unidade
  perdaPercent: number
  tempoPreparoMin?: number | null
  validadeDias?: number | null
  ativo: boolean
  itens: Item[]
}

const UNIDADES: Unidade[] = ["G", "KG", "ML", "L", "UN"]

export function FormularioReceita({
  insumos, subReceitas,
  inicial,
  id,
  calculoNutricional,
  explicacao,
}: {
  insumos: Insumo[]
  subReceitas: { id: string; nome: string; rendimentoUnidade: Unidade }[]
  inicial?: Receita
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
}) {
  const router = useRouter()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [form, setForm] = useState<Receita>(
    inicial ?? { nome: "", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [] },
  )
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState(1)
  const [unidade, setUnidade] = useState<UnidadeDigitada>("G")
  const [bruta, setBruta] = useState(true)

  const formatar = (v: Partial<Receita>) => setForm((f) => ({ ...f, ...v }))

  const sub = subReceitas.find((r) => `receita:${r.id}` === novoId)
  const insumoSelecionado = insumos.find((i) => i.id === novoId)
  const medidas = [
    ...(insumoSelecionado?.xicaraNaBase ? [{ value: "XICARA", label: "Xícara" }] : []),
    ...(insumoSelecionado?.colherNaBase ? [{ value: "COLHER", label: "Colher" }] : []),
  ]

  function adicionar() {
    if (!insumoSelecionado && !sub) return
    const fator = unidade === "XICARA" ? insumoSelecionado?.xicaraNaBase : insumoSelecionado?.colherNaBase
    const caseira = unidade === "XICARA" || unidade === "COLHER"
    if (caseira && !fator) return
    const quantidadeBase = caseira ? converterMedidaCaseira(quantidade, fator!) : quantidade
    if (quantidadeBase <= 0) return setErro("Informe uma quantidade acima de zero.")
    setForm((f) => ({
      ...f,
      itens: [
        ...f.itens,
        {
          insumoId: sub ? null : novoId, subReceitaId: sub?.id ?? null,
          quantidade: quantidadeBase,
          unidade: unidade === "XICARA" || unidade === "COLHER" ? insumoSelecionado!.unidadeBase : unidade,
          quantidadeEhBruta: !sub && bruta,
          ordem: f.itens.length,
        },
      ],
    }))
  }

  async function salvar() {
    setErro("")
    setSalvando(true)
    try {
      if (id) await atualizar(`/api/v1/receitas/${id}`, form)
      else await postar<{ id: string }>("/api/v1/receitas", form)
      router.push("/receitas")
      router.refresh()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a receita.")
    } finally {
      setSalvando(false)
    }
  }

  const resumo = form.itens.map((item) => ({ ...item, insumo: insumos.find((i) => i.id === item.insumoId) }))
  const Linha = celular ? VStack : HStack
  const painelResumo = (
    <VStack gap={3}>
      <Text>Os custos são calculados ao salvar a receita.</Text>
      <Text>
        Rendimento: {form.rendimentoQtde} {form.rendimentoUnidade}
      </Text>
      <Text>{form.itens.length} itens</Text>
    </VStack>
  )
  const botaoSalvar = <Button label={id ? "Salvar alterações" : "Salvar receita"} variant="primary" size="lg" isLoading={salvando} onClick={salvar} />

  return (
    <Layout
      contentWidth={1080}
      end={
        celular ? undefined : (
          <LayoutPanel hasDivider>
            <VStack gap={3}>
              <Heading level={2}>Resumo de custo</Heading>
              {painelResumo}
            </VStack>
          </LayoutPanel>
        )
      }
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3}><Heading level={1}>{id ? "Editar receita" : "Nova receita"}</Heading></HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {id ? <ResumoNutricionalProduto calculo={calculoNutricional ?? null} explicacao={explicacao} /> : null}
            {id ? <PreviaNutricional tipo="receita" id={id} itens={form.itens} rendimentoQtde={form.rendimentoQtde} rendimentoUnidade={form.rendimentoUnidade} /> : null}
            {erro ? (
              <Banner status="error" title="Não foi possível salvar" description={erro} collapsible={false} />
            ) : null}
            <TextInput label="Nome" value={form.nome} onChange={(nome) => formatar({ nome })} />
            <TextArea
              label="Descrição"
              value={form.descricao ?? ""}
              onChange={(descricao) => formatar({ descricao })}
            />
            <Linha gap={3} wrap={celular ? undefined : "wrap"}>
              <NumberInput
                label="Rendimento"
                min={0.001}
                value={form.rendimentoQtde}
                onChange={(rendimentoQtde) => formatar({ rendimentoQtde })}
              />
              <Selector
                label="Unidade do rendimento"
                value={form.rendimentoUnidade}
                onChange={(v) => v && formatar({ rendimentoUnidade: v as Unidade })}
                options={[...UNIDADES.map((v) => ({ value: v, label: v }))]}
              />
              <NumberInput
                label="Perda (%)"
                min={0}
                max={99.99}
                step={0.01}
                value={form.perdaPercent}
                onChange={(perdaPercent) => formatar({ perdaPercent })}
              />
            </Linha>
            <NumberInput
              label="Tempo de preparo (minutos)"
              min={0}
              isIntegerOnly
              value={form.tempoPreparoMin ?? 0}
              onChange={(tempoPreparoMin) => formatar({ tempoPreparoMin })}
            />
            <NumberInput
              label="Validade (dias)"
              min={0}
              isIntegerOnly
              value={form.validadeDias ?? 0}
              onChange={(validadeDias) => formatar({ validadeDias })}
            />
            <TextArea
              label="Modo de preparo"
              value={form.modoPreparo ?? ""}
              onChange={(modoPreparo) => formatar({ modoPreparo })}
            />
            <Heading level={2}>Itens da receita</Heading>
            <Linha gap={3} wrap={celular ? undefined : "wrap"}>
              <Selector
                label="Insumo ou sub-receita"
                value={novoId}
                onChange={(v) => {
                  setNovoId(v ?? "")
                  setUnidade(insumos.find((i) => i.id === v)?.unidadeBase ?? subReceitas.find((r) => `receita:${r.id}` === v)?.rendimentoUnidade ?? "G")
                }}
                options={[...insumos.map((i) => ({ value: i.id, label: `${i.nome} · ${i.tipo}` })), ...subReceitas.map((r) => ({ value: `receita:${r.id}`, label: `${r.nome} · Sub-receita` }))]}
              />
              <NumberInput
                label="Quantidade"
                min={0.001}
                value={quantidade}
                onChange={(v) => setQuantidade(v ?? 0)}
              />
              <Selector
                label="Unidade"
                value={unidade}
                onChange={(v) => v && setUnidade(v as UnidadeDigitada)}
                options={[...UNIDADES.map((v) => ({ value: v, label: v })), ...medidas]}
              />
              {!sub ? <Switch label="Quantidade bruta" value={bruta} onChange={setBruta} /> : null}
              <Button label="Adicionar item" variant="secondary" size="lg" onClick={adicionar} />
            </Linha>
            {resumo.map((item, index) => (
              <HStack key={`${item.insumoId}-${index}`} gap={3} vAlign="center" wrap="wrap">
                <Text>
                  {item.insumo?.nome ?? subReceitas.find((r) => r.id === item.subReceitaId)?.nome ?? (item.subReceitaId ? "Sub-receita" : "Insumo")} · {item.quantidade} {item.unidade}
                </Text>
                <Button
                  label="Mover para cima"
                  variant="ghost"
                  isDisabled={index === 0}
                  onClick={() =>
                    setForm((f) => {
                      const itens = [...f.itens]
                      ;[itens[index - 1], itens[index]] = [itens[index]!, itens[index - 1]!]
                      return { ...f, itens: itens.map((x, i) => ({ ...x, ordem: i })) }
                    })
                  }
                />
                <Button
                  label="Mover para baixo"
                  variant="ghost"
                  isDisabled={index === resumo.length - 1}
                  onClick={() =>
                    setForm((f) => {
                      const itens = [...f.itens]
                      ;[itens[index + 1], itens[index]] = [itens[index]!, itens[index + 1]!]
                      return { ...f, itens: itens.map((x, i) => ({ ...x, ordem: i })) }
                    })
                  }
                />
                <Button
                  label="Remover"
                  variant="ghost"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      itens: f.itens.filter((_, i) => i !== index).map((x, i) => ({ ...x, ordem: i })),
                    }))
                  }
                />
              </HStack>
            ))}
            <Switch label="Receita ativa" value={form.ativo} onChange={(ativo) => formatar({ ativo })} />
            {celular ? (
              <>
                <Collapsible
                  defaultIsOpen={false}
                  trigger={<Heading level={2}>Resumo de custo</Heading>}
                >
                  {painelResumo}
                </Collapsible>
                <ResumoFixo
                  titulo="Resumo da receita"
                  itens={[
                    { rotulo: "Rendimento", valor: `${form.rendimentoQtde} ${form.rendimentoUnidade}` },
                    { rotulo: "Itens", valor: String(form.itens.length) },
                  ]}
                  acao={botaoSalvar}
                />
              </>
            ) : (
              botaoSalvar
            )}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
