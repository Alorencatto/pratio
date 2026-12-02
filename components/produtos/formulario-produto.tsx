"use client"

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
import { useEffect, useState } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { ResumoFixo } from "@/components/comuns/resumo-fixo"
import { formatarReais, ROTULO_TIPO_PRODUTO } from "@/lib/domain/rotulos"
import type { TipoProduto } from "@/lib/generated/prisma/enums"
import { atualizar, postar } from "@/lib/http/cliente"

import { CalculadoraDePreco, type SimulacaoDePreco } from "./calculadora-de-preco"
import { type CalculoNutricionalProduto, type ExplicacaoNutricional } from "./resumo-nutricional-produto"
import { SecaoNutricionalProduto } from "./secao-nutricional-produto"
import { ResumoAlergenicos, type ResumoAlergenicosProdutoData } from "./resumo-alergenicos"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"
interface Opcao {
  id: string
  nome: string
  tipo: string
  unidade: Unidade
}
interface Item {
  insumoId: string | null
  receitaId: string | null
  quantidade: number
  unidade: Unidade
  ordem: number
}
interface Form {
  nome: string
  descricao?: string
  tipo: TipoProduto
  categoriaId: string | null
  rotuloUnidadeVenda: string
  tempoPreparoMin?: number | null
  validadeDias?: number | null
  margemAlvoPercent?: number
  precoVendaCentavos?: number
  ativo: boolean
  pesoLiquidoG?: number | null
  porcaoQuantidade?: number | null
  porcaoUnidade?: "G" | "ML" | "UN" | null
  porcoesPorEmbalagem?: number | null
  medidaCaseira?: string | null
  exibirNutricional?: boolean
  itens: Item[]
}

const UNIDADES: Unidade[] = ["G", "KG", "ML", "L", "UN"]
const TIPOS_PRODUTO: TipoProduto[] = ["MARMITA", "DOCE", "SALGADO", "BEBIDA", "KIT", "OUTRO"]

export function FormularioProduto({
  opcoes,
  categorias,
  inicial,
  id,
  calculoNutricional,
  explicacao,
  resumoAlergenicos,
  bloqueiosDoRotulo,
}: {
  opcoes: Opcao[]
  categorias: { id: string; nome: string }[]
  inicial?: Form
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  resumoAlergenicos?: ResumoAlergenicosProdutoData | null
  bloqueiosDoRotulo?: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> } | null
}) {
  const router = useRouter()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [form, setForm] = useState<Form>(
    inicial ?? { nome: "", tipo: "OUTRO", categoriaId: null, rotuloUnidadeVenda: "un", ativo: true, itens: [] },
  )
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState(1)
  const [unidade, setUnidade] = useState<Unidade>("UN")
  const [simulacao, setSimulacao] = useState<SimulacaoDePreco | null>(null)
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)

  const set = (v: Partial<Form>) => setForm((f) => ({ ...f, ...v }))

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!form.itens.length) return
      try {
        setSimulacao(
          await postar<SimulacaoDePreco>("/api/v1/produtos/simular-preco", {
            itens: form.itens,
            tempoPreparoMin: form.tempoPreparoMin,
            margemAlvoPercent: form.margemAlvoPercent,
            precoVendaCentavos: form.precoVendaCentavos,
          }),
        )
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível simular o preço.")
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [form.itens, form.tempoPreparoMin, form.margemAlvoPercent, form.precoVendaCentavos])

  function adicionar() {
    const opcao = opcoes.find((o) => o.id === novoId)
    if (!opcao) return
    set({
      itens: [
        ...form.itens,
        {
          insumoId: opcao.tipo === "RECEITA" ? null : opcao.id,
          receitaId: opcao.tipo === "RECEITA" ? opcao.id : null,
          quantidade,
          unidade: opcao.unidade,
          ordem: form.itens.length,
        },
      ],
    })
  }

  async function salvar() {
    setErro("")
    setSalvando(true)
    try {
      if (id) await atualizar(`/api/v1/produtos/${id}`, form)
      else await postar("/api/v1/produtos", form)
      router.push("/produtos")
      router.refresh()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o produto.")
    } finally {
      setSalvando(false)
    }
  }

  const calculadora = (
    <CalculadoraDePreco
      simulacao={simulacao}
      onAplicarSugerido={(precoVendaCentavos) => set({ precoVendaCentavos })}
    />
  )

  const Linha = celular ? VStack : HStack
  const botaoSalvar = (
    <Button
      label={id ? "Salvar alterações" : "Salvar produto"}
      variant="primary"
      size="lg"
      isLoading={salvando}
      onClick={salvar}
    />
  )

  const itensResumo = simulacao
    ? [
        { rotulo: "Custo", valor: formatarReais(simulacao.custoTotal) },
        { rotulo: "Preço", valor: formatarReais(form.precoVendaCentavos ?? simulacao.precoSugeridoCentavos) },
        { rotulo: "Margem", valor: `${simulacao.margemRealPercent.toFixed(1)}%` },
      ]
    : [{ rotulo: "Itens na composição", valor: String(form.itens.length) }]

  return (
    <Layout
      contentWidth={1060}
      end={
        celular ? undefined : (
          <LayoutPanel hasDivider>
            <VStack gap={3}>
              <Heading level={2}>Calculadora de preço</Heading>
              {calculadora}
            </VStack>
          </LayoutPanel>
        )
      }
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3}>
            <Heading level={1}>{id ? "Editar produto" : "Novo produto"}</Heading>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? <Banner status="error" title="Atenção" description={erro} collapsible={false} /> : null}
            {id ? <ResumoAlergenicos dados={resumoAlergenicos ?? null} /> : null}
            <TextInput label="Nome" value={form.nome} onChange={(nome) => set({ nome })} />
            <TextArea
              label="Descrição"
              value={form.descricao ?? ""}
              onChange={(descricao) => set({ descricao })}
            />
            <Linha gap={3} wrap={celular ? undefined : "wrap"}>
              <Selector
                label="Tipo"
                value={form.tipo}
                onChange={(tipo) => tipo && set({ tipo: tipo as TipoProduto })}
                options={TIPOS_PRODUTO.map((v) => ({ value: v, label: ROTULO_TIPO_PRODUTO[v] }))}
              />
              <Selector
                label="Categoria"
                value={form.categoriaId}
                onChange={(categoriaId) => set({ categoriaId })}
                options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
                hasClear
              />
              <TextInput
                label="Unidade vendida"
                value={form.rotuloUnidadeVenda}
                onChange={(rotuloUnidadeVenda) => set({ rotuloUnidadeVenda })}
              />
            </Linha>
            <NumberInput
              label="Tempo de preparo por unidade (minutos)"
              min={0}
              value={form.tempoPreparoMin ?? 0}
              onChange={(tempoPreparoMin) => set({ tempoPreparoMin })}
            />
            <NumberInput
              label="Validade (dias)"
              min={0}
              isIntegerOnly
              value={form.validadeDias ?? 0}
              onChange={(validadeDias) => set({ validadeDias })}
            />
            <SecaoNutricionalProduto id={id} celular={celular} calculo={calculoNutricional ?? null} explicacao={explicacao ?? null} bloqueios={bloqueiosDoRotulo ?? null} itens={form.itens} porcoes={form.porcoesPorEmbalagem} peso={form.pesoLiquidoG} porcao={form.porcaoQuantidade} unidade={form.porcaoUnidade} porcoesEmbalagem={form.porcoesPorEmbalagem} medida={form.medidaCaseira} exibir={form.exibirNutricional} set={set} />
            <NumberInput
              label="Margem alvo (%)"
              min={0}
              max={99.99}
              step={0.01}
              value={form.margemAlvoPercent ?? 40}
              onChange={(margemAlvoPercent) => set({ margemAlvoPercent })}
            />
            <Heading level={2}>Composição</Heading>
            <Linha gap={3} wrap={celular ? undefined : "wrap"}>
              <Selector
                label="Insumo ou receita"
                value={novoId}
                onChange={(v) => setNovoId(v ?? "")}
                options={opcoes.map((o) => ({ value: o.id, label: `${o.nome} · ${o.tipo}` }))}
              />
              <NumberInput
                label="Quantidade"
                min={0.001}
                value={quantidade}
                onChange={(v) => setQuantidade(v ?? 1)}
              />
              <Selector
                label="Unidade"
                value={unidade}
                onChange={(v) => v && setUnidade(v as Unidade)}
                options={UNIDADES.map((v) => ({ value: v, label: v }))}
              />
              <Button label="Adicionar item" variant="secondary" size="lg" onClick={adicionar} />
            </Linha>
            {form.itens.map((item, index) => (
              <HStack key={`${item.insumoId}-${item.receitaId}-${index}`} gap={2} vAlign="center">
                <Text>{opcoes.find((o) => o.id === (item.insumoId ?? item.receitaId))?.nome} · {item.quantidade} {item.unidade}</Text>
                <Button label="Remover" variant="ghost" onClick={() => set({ itens: form.itens.filter((_, n) => n !== index).map((atual, ordem) => ({ ...atual, ordem })) })} />
              </HStack>
            ))}
            {simulacao ? (
              <CampoMoeda
                label="Preço praticado"
                value={form.precoVendaCentavos ?? simulacao.precoSugeridoCentavos}
                onChange={(precoVendaCentavos) => set({ precoVendaCentavos })}
              />
            ) : null}
            <Switch label="Produto ativo" value={form.ativo} onChange={(ativo) => set({ ativo })} />
            {celular ? (
              <>
                <Collapsible
                  defaultIsOpen={false}
                  trigger={<Heading level={2}>Calculadora de preço</Heading>}
                >
                  {calculadora}
                </Collapsible>
                <ResumoFixo titulo="Resumo do preço" itens={itensResumo} acao={botaoSalvar} />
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
