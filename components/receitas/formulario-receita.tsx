"use client"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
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
import { atualizar, postar } from "@/lib/http/cliente"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"
interface Insumo { id: string; nome: string; tipo: string; unidadeBase: "G" | "ML" | "UN" }
interface Item { insumoId: string | null; subReceitaId: string | null; quantidade: number; unidade: Unidade; quantidadeEhBruta: boolean; ordem: number }
interface Receita { nome: string; descricao?: string; modoPreparo?: string; rendimentoQtde: number; rendimentoUnidade: Unidade; perdaPercent: number; tempoPreparoMin?: number | null; validadeDias?: number | null; ativo: boolean; itens: Item[] }
const UNIDADES: Unidade[] = ["G", "KG", "ML", "L", "UN"]
export function FormularioReceita({ insumos, inicial, id }: { insumos: Insumo[]; inicial?: Receita; id?: string }) {
  const router = useRouter()
  const [form, setForm] = useState<Receita>(inicial ?? { nome: "", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [] })
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState(1)
  const [unidade, setUnidade] = useState<Unidade>("G")
  const [bruta, setBruta] = useState(true)
  const formatar = (v: Partial<Receita>) => setForm((f) => ({ ...f, ...v }))
  function adicionar() {
    if (!novoId) return
    setForm((f) => ({ ...f, itens: [...f.itens, { insumoId: novoId, subReceitaId: null, quantidade, unidade, quantidadeEhBruta: bruta, ordem: f.itens.length }] }))
  }
  async function salvar() {
    setErro(""); setSalvando(true)
    try {
      if (id) await atualizar(`/api/v1/receitas/${id}`, form)
      else await postar<{ id: string }>("/api/v1/receitas", form)
      router.push("/receitas"); router.refresh()
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a receita.") }
    finally { setSalvando(false) }
  }
  const resumo = form.itens.map((item) => ({ ...item, insumo: insumos.find((i) => i.id === item.insumoId) }))
  return <Layout contentWidth={1080} end={<LayoutPanel hasDivider><VStack gap={3}><Heading level={2}>Resumo de custo</Heading><Text>Os custos são calculados ao salvar a receita.</Text><Text>{form.itens.length} itens</Text></VStack></LayoutPanel>} header={<LayoutHeader hasDivider><HStack gap={3}><Heading level={1}>{id ? "Editar receita" : "Nova receita"}</Heading></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    {erro ? <Banner status="error" title="Não foi possível salvar" description={erro} collapsible={false} /> : null}
    <TextInput label="Nome" value={form.nome} onChange={(nome) => formatar({ nome })} />
    <TextArea label="Descrição" value={form.descricao ?? ""} onChange={(descricao) => formatar({ descricao })} />
    <HStack gap={3} wrap="wrap"><NumberInput label="Rendimento" min={0.001} value={form.rendimentoQtde} onChange={(rendimentoQtde) => formatar({ rendimentoQtde })} /><Selector label="Unidade do rendimento" value={form.rendimentoUnidade} onChange={(v) => v && formatar({ rendimentoUnidade: v as Unidade })} options={UNIDADES.map((v) => ({ value: v, label: v }))} /><NumberInput label="Perda (%)" min={0} max={99.99} step={0.01} value={form.perdaPercent} onChange={(perdaPercent) => formatar({ perdaPercent })} /></HStack>
    <NumberInput label="Tempo de preparo (minutos)" min={0} isIntegerOnly value={form.tempoPreparoMin ?? 0} onChange={(tempoPreparoMin) => formatar({ tempoPreparoMin })} />
    <NumberInput label="Validade (dias)" min={0} isIntegerOnly value={form.validadeDias ?? 0} onChange={(validadeDias) => formatar({ validadeDias })} />
    <TextArea label="Modo de preparo" value={form.modoPreparo ?? ""} onChange={(modoPreparo) => formatar({ modoPreparo })} />
    <Heading level={2}>Itens da receita</Heading>
    <HStack gap={3} wrap="wrap"><Selector label="Insumo" value={novoId} onChange={(v) => setNovoId(v ?? "")} options={insumos.map((i) => ({ value: i.id, label: `${i.nome} · ${i.tipo}` }))} /><NumberInput label="Quantidade" min={0.001} value={quantidade} onChange={(v) => setQuantidade(v ?? 0)} /><Selector label="Unidade" value={unidade} onChange={(v) => v && setUnidade(v as Unidade)} options={UNIDADES.map((v) => ({ value: v, label: v }))} /><Switch label="Quantidade bruta" value={bruta} onChange={setBruta} /><Button label="Adicionar item" variant="secondary" onClick={adicionar} /></HStack>
    {resumo.map((item, index) => <HStack key={`${item.insumoId}-${index}`} gap={3} vAlign="center"><Text>{item.insumo?.nome ?? "Insumo"} · {item.quantidade} {item.unidade}</Text><Button label="Mover para cima" variant="ghost" isDisabled={index === 0} onClick={() => setForm((f) => { const itens = [...f.itens]; [itens[index - 1], itens[index]] = [itens[index]!, itens[index - 1]!]; return { ...f, itens: itens.map((x, i) => ({ ...x, ordem: i })) } })} /><Button label="Mover para baixo" variant="ghost" isDisabled={index === resumo.length - 1} onClick={() => setForm((f) => { const itens = [...f.itens]; [itens[index + 1], itens[index]] = [itens[index]!, itens[index + 1]!]; return { ...f, itens: itens.map((x, i) => ({ ...x, ordem: i })) } })} /><Button label="Remover" variant="ghost" onClick={() => setForm((f) => ({ ...f, itens: f.itens.filter((_, i) => i !== index).map((x, i) => ({ ...x, ordem: i })) }))} /></HStack>)}
    <Switch label="Receita ativa" value={form.ativo} onChange={(ativo) => formatar({ ativo })} />
    <Button label={id ? "Salvar alterações" : "Salvar receita"} variant="primary" isLoading={salvando} onClick={salvar} />
  </VStack></LayoutContent>} />
}
