"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { errosDaApi, idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"
import { formatarQuantidade, type Unidade } from "@/components/produtos/composicao"
import { ResumoNutricionalProduto, type CalculoNutricionalProduto, type ExplicacaoNutricional } from "@/components/produtos/resumo-nutricional-produto"
import { atualizar, postar } from "@/lib/http/cliente"

import { estimarCustoDaReceita, type ItemDaReceita } from "./custo-da-receita"
import { ItensDaReceita, type InsumoDaReceita, type SubReceitaDaLista } from "./itens-da-receita"
import { ResumoDaReceita } from "./resumo-da-receita"
import { traduzirCampoDaReceita, validarReceita } from "./validacao-receita"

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
  itens: ItemDaReceita[]
}

const UNIDADES: Unidade[] = ["G", "KG", "ML", "L", "UN"]

/**
 * Cadastro e edição de receita (RF-203, RF-204), no painel desktop do ADR 0038:
 * 1 identificação e rendimento, 2 itens, 3 custo ao lado com Salvar, 4 preparo e descrição abaixo.
 */
export function FormularioReceita({
  insumos,
  subReceitas,
  inicial,
  id,
  calculoNutricional,
  explicacao,
}: {
  insumos: (InsumoDaReceita & { custoPorUnidadeBaseCentavos?: number | null; fatorCorrecao?: number })[]
  subReceitas: (SubReceitaDaLista & { custoPorRendimentoCentavos?: number | null })[]
  inicial?: Receita
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
}) {
  const router = useRouter()
  const [form, setForm] = useState<Receita>(
    inicial ?? { nome: "", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [] },
  )
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")
  const [salvando, setSalvando] = useState(false)

  const set = (v: Partial<Receita>) => setForm((f) => ({ ...f, ...v }))
  const podeVerCusto = insumos.some((i) => typeof i.custoPorUnidadeBaseCentavos === "number") || subReceitas.some((r) => typeof r.custoPorRendimentoCentavos === "number")
  const estimativa = form.itens.length ? estimarCustoDaReceita(form, insumos, subReceitas) : null
  const nomeDoItem = (item: ItemDaReceita) =>
    insumos.find((i) => i.id === item.insumoId)?.nome ?? subReceitas.find((r) => r.id === item.subReceitaId)?.nome ?? "este item"

  async function salvar() {
    const locais = validarReceita(form, nomeDoItem)
    setGeral("")
    setErros(locais)
    if (locais.length) return
    setSalvando(true)
    try {
      if (id) await atualizar(`/api/v1/receitas/${id}`, form)
      else await postar<{ id: string }>("/api/v1/receitas", form)
      router.push("/receitas")
      router.refresh()
    } catch (e) {
      const r = errosDaApi(e, traduzirCampoDaReceita, { UNIDADE_INCOMPATIVEL: "itens", SUBRECEITA_INVALIDA: "itens", CICLO_DE_RECEITA: "itens" })
      setErros(r.erros)
      setGeral(r.geral)
    } finally {
      setSalvando(false)
    }
  }

  const acoes = (
    <VStack gap={2}>
      <Button label={id ? "Salvar alterações" : "Salvar receita"} variant="primary" width="100%" isLoading={salvando} onClick={salvar} />
      <Button label="Cancelar" variant="ghost" width="100%" href="/receitas" />
    </VStack>
  )

  return (
    <PainelDeFormulario
      titulo={id ? "Editar receita" : "Nova receita"}
      usarAbas
      erros={erros.length || geral ? <ResumoDeErros erros={erros} geral={geral} /> : null}
      identidade={
        <>
          <Heading level={2}>1. Identificação e rendimento</Heading>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
            <TextInput
              id={idDoCampo("nome")}
              label="Nome"
              isRequired
              autoComplete="off"
              value={form.nome}
              onChange={(nome) => set({ nome })}
              status={statusDoCampo(erros, "nome")}
            />
            <NumberInput
              id={idDoCampo("rendimentoQtde")}
              label="Rendimento"
              min={0.001}
              formatValue={formatarQuantidade}
              value={form.rendimentoQtde}
              onChange={(rendimentoQtde) => set({ rendimentoQtde: rendimentoQtde ?? 0 })}
              status={statusDoCampo(erros, "rendimentoQtde")}
            />
            <Selector
              label="Unidade do rendimento"
              value={form.rendimentoUnidade}
              onChange={(v) => v && set({ rendimentoUnidade: v as Unidade })}
              options={UNIDADES.map((v) => ({ value: v, label: v }))}
            />
            <NumberInput
              id={idDoCampo("perdaPercent")}
              label="Perda (%)"
              min={0}
              max={99.99}
              step={0.5}
              value={form.perdaPercent}
              onChange={(perdaPercent) => set({ perdaPercent: perdaPercent ?? 0 })}
              status={statusDoCampo(erros, "perdaPercent")}
            />
          </section>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
            <NumberInput
              id={idDoCampo("tempoPreparoMin")}
              label="Tempo de preparo (min)"
              isOptional
              min={0}
              isIntegerOnly
              value={form.tempoPreparoMin ?? null}
              onChange={(tempoPreparoMin) => set({ tempoPreparoMin })}
              status={statusDoCampo(erros, "tempoPreparoMin")}
            />
            <NumberInput
              id={idDoCampo("validadeDias")}
              label="Validade (dias)"
              isOptional
              min={0}
              isIntegerOnly
              value={form.validadeDias ?? null}
              onChange={(validadeDias) => set({ validadeDias })}
              status={statusDoCampo(erros, "validadeDias")}
            />
            <Switch label="Receita ativa" value={form.ativo} onChange={(ativo) => set({ ativo })} />
          </section>
        </>
      }
      rotuloDoTrabalho="Itens da receita"
      trabalho={<ItensDaReceita insumos={insumos} subReceitas={subReceitas} itens={form.itens} onChange={(itens) => set({ itens })} erros={erros} />}
      rotuloDoResumo="Custo da receita"
      resumo={<ResumoDaReceita estimativa={estimativa} quantidadeDeItens={form.itens.length} podeVerCusto={podeVerCusto} acoes={acoes} />}
      rotuloDoCliente="Preparo e descrição"
      cliente={
        <>
          <Heading level={2}>4. Preparo e descrição</Heading>
          <TextArea
            id={idDoCampo("modoPreparo")}
            label="Modo de preparo"
            isOptional
            value={form.modoPreparo ?? ""}
            onChange={(modoPreparo) => set({ modoPreparo })}
            status={statusDoCampo(erros, "modoPreparo")}
          />
          <TextArea
            id={idDoCampo("descricao")}
            label="Descrição"
            isOptional
            description="Até 500 caracteres."
            value={form.descricao ?? ""}
            onChange={(descricao) => set({ descricao })}
            status={statusDoCampo(erros, "descricao")}
          />
          {id ? <ResumoNutricionalProduto calculo={calculoNutricional ?? null} explicacao={explicacao} /> : null}
          {id ? <PreviaNutricional tipo="receita" id={id} itens={form.itens} rendimentoQtde={form.rendimentoQtde} rendimentoUnidade={form.rendimentoUnidade} /> : null}
        </>
      }
    />
  )
}
