"use client"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader, LayoutPanel } from "@astryxdesign/core/Layout"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { atualizar, postar } from "@/lib/http/cliente"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"
interface Opcao { id: string; nome: string; tipo: string; unidade: Unidade }
interface Item { insumoId: string | null; receitaId: string | null; quantidade: number; unidade: Unidade; ordem: number }
interface Form { nome: string; descricao?: string; tipo: "MARMITA" | "DOCE" | "SALGADO" | "BEBIDA" | "KIT" | "OUTRO"; categoriaId: string | null; rotuloUnidadeVenda: string; tempoPreparoMin?: number | null; validadeDias?: number | null; margemAlvoPercent?: number; precoVendaCentavos?: number; ativo: boolean; itens: Item[] }
interface Simulacao { custoTotal: number; precoSugeridoCentavos: number; precoVendaCentavos: number; margemRealPercent: number; lucroUnitarioCentavos: number; alerta: "OK" | "ATENCAO" | "NEGATIVA" }
const unidades: Unidade[] = ["G", "KG", "ML", "L", "UN"]
export function FormularioProduto({ opcoes, categorias, inicial, id }: { opcoes: Opcao[]; categorias: { id: string; nome: string }[]; inicial?: Form; id?: string }) {
  const router = useRouter()
  const [form, setForm] = useState<Form>(inicial ?? { nome: "", tipo: "OUTRO", categoriaId: null, rotuloUnidadeVenda: "un", ativo: true, itens: [] })
  const [novoId, setNovoId] = useState(""); const [quantidade, setQuantidade] = useState(1); const [unidade, setUnidade] = useState<Unidade>("UN")
  const [simulacao, setSimulacao] = useState<Simulacao | null>(null); const [erro, setErro] = useState(""); const [salvando, setSalvando] = useState(false)
  const set = (v: Partial<Form>) => setForm((f) => ({ ...f, ...v }))
  useEffect(() => {
    const timer = setTimeout(async () => { if (!form.itens.length) return; try { setSimulacao(await postar<Simulacao>("/api/v1/produtos/simular-preco", { itens: form.itens, tempoPreparoMin: form.tempoPreparoMin, margemAlvoPercent: form.margemAlvoPercent, precoVendaCentavos: form.precoVendaCentavos })) } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível simular o preço.") } }, 400)
    return () => clearTimeout(timer)
  }, [form.itens, form.tempoPreparoMin, form.margemAlvoPercent, form.precoVendaCentavos])
  function adicionar() {
    const opcao = opcoes.find((o) => o.id === novoId)
    if (!opcao) return
    set({ itens: [...form.itens, { insumoId: opcao.tipo === "RECEITA" ? null : opcao.id, receitaId: opcao.tipo === "RECEITA" ? opcao.id : null, quantidade, unidade: opcao.unidade, ordem: form.itens.length }] })
  }
  async function salvar() {
    setErro(""); setSalvando(true)
    try { if (id) await atualizar(`/api/v1/produtos/${id}`, form); else await postar("/api/v1/produtos", form); router.push("/produtos"); router.refresh() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar o produto.") } finally { setSalvando(false) }
  }
  return <Layout contentWidth={1060} end={<LayoutPanel hasDivider><VStack gap={3}><Heading level={2}>Calculadora de preço</Heading>{simulacao ? <Card><VStack gap={2}><Text>Custo: {(simulacao.custoTotal / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Text><Text>Preço sugerido: {(simulacao.precoSugeridoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Text><Text>Margem real: {simulacao.margemRealPercent.toFixed(1)}%</Text><Text>Lucro por unidade: {(simulacao.lucroUnitarioCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Text><Button label="Aplicar preço sugerido" variant="secondary" onClick={() => set({ precoVendaCentavos: simulacao.precoSugeridoCentavos })} /></VStack></Card> : <Text>Adicione itens para calcular o preço.</Text>}{simulacao?.alerta === "NEGATIVA" ? <Banner status="error" title="Margem negativa" description="O preço praticado está abaixo do custo após taxas e impostos." collapsible={false} /> : simulacao?.alerta === "ATENCAO" ? <Banner status="warning" title="Margem abaixo do esperado" description="A margem real está abaixo de metade da margem alvo." collapsible={false} /> : null}</VStack></LayoutPanel>} header={<LayoutHeader hasDivider><HStack gap={3}><Heading level={1}>{id ? "Editar produto" : "Novo produto"}</Heading></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    {erro ? <Banner status="error" title="Atenção" description={erro} collapsible={false} /> : null}
    <TextInput label="Nome" value={form.nome} onChange={(nome) => set({ nome })} /><TextArea label="Descrição" value={form.descricao ?? ""} onChange={(descricao) => set({ descricao })} />
    <HStack gap={3} wrap="wrap"><Selector label="Tipo" value={form.tipo} onChange={(tipo) => tipo && set({ tipo: tipo as Form["tipo"] })} options={["MARMITA", "DOCE", "SALGADO", "BEBIDA", "KIT", "OUTRO"].map((v) => ({ value: v, label: v }))} /><Selector label="Categoria" value={form.categoriaId} onChange={(categoriaId) => set({ categoriaId })} options={categorias.map((c) => ({ value: c.id, label: c.nome }))} hasClear /><TextInput label="Unidade vendida" value={form.rotuloUnidadeVenda} onChange={(rotuloUnidadeVenda) => set({ rotuloUnidadeVenda })} /></HStack>
    <NumberInput label="Tempo de preparo por unidade (minutos)" min={0} value={form.tempoPreparoMin ?? 0} onChange={(tempoPreparoMin) => set({ tempoPreparoMin })} /><NumberInput label="Validade (dias)" min={0} isIntegerOnly value={form.validadeDias ?? 0} onChange={(validadeDias) => set({ validadeDias })} /><NumberInput label="Margem alvo (%)" min={0} max={99.99} step={0.01} value={form.margemAlvoPercent ?? 40} onChange={(margemAlvoPercent) => set({ margemAlvoPercent })} />
    <Heading level={2}>Composição</Heading><HStack gap={3} wrap="wrap"><Selector label="Insumo ou receita" value={novoId} onChange={(v) => setNovoId(v ?? "")} options={opcoes.map((o) => ({ value: o.id, label: `${o.nome} · ${o.tipo}` }))} /><NumberInput label="Quantidade" min={0.001} value={quantidade} onChange={(v) => setQuantidade(v ?? 1)} /><Selector label="Unidade" value={unidade} onChange={(v) => v && setUnidade(v as Unidade)} options={unidades.map((v) => ({ value: v, label: v }))} /><Button label="Adicionar item" variant="secondary" onClick={adicionar} /></HStack>
    {form.itens.map((i, index) => <HStack key={`${i.insumoId}-${i.receitaId}-${index}`} gap={2} vAlign="center"><Text>{opcoes.find((o) => o.id === (i.insumoId ?? i.receitaId))?.nome} · {i.quantidade} {i.unidade}</Text><Button label="Remover" variant="ghost" onClick={() => set({ itens: form.itens.filter((_, n) => n !== index).map((item, ordem) => ({ ...item, ordem })) })} /></HStack>)}
    {simulacao ? <CampoMoeda label="Preço praticado" value={form.precoVendaCentavos ?? simulacao.precoSugeridoCentavos} onChange={(precoVendaCentavos) => set({ precoVendaCentavos })} /> : null}<Switch label="Produto ativo" value={form.ativo} onChange={(ativo) => set({ ativo })} /><Button label={id ? "Salvar alterações" : "Salvar produto"} variant="primary" isLoading={salvando} onClick={salvar} />
  </VStack></LayoutContent>} />
}
