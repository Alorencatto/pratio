"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { idDoCampo, statusDoCampo } from "@/components/comuns/erros-de-campo"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import type { Unidade } from "@/components/produtos/composicao"
import type { CalculoNutricionalProduto, ExplicacaoNutricional } from "@/components/produtos/resumo-nutricional-produto"
import { ErroApi, excluir } from "@/lib/http/cliente"

import { estimarCustoDaReceita, estimarRendimentoDosItens, type ItemDaReceita } from "./custo-da-receita"
import {
  ehEtapaDaReceita,
  etapaSeguinteDaReceita,
  rotuloDaEtapa,
  rotuloDoContinuar,
  type EtapaDaReceita,
} from "./etapas-da-receita"
import { type InsumoDaReceita, type SubReceitaDaLista } from "./itens-da-receita"
import { AvisoRendimentoReal, type ResumoRendimentoUI } from "./aviso-rendimento-real"
import { ResumoDaReceita } from "./resumo-da-receita"
import { SecaoNutricaoReceita } from "./secao-nutricao-receita"
import { SecaoTrabalhoReceita } from "./secao-trabalho-receita"
import { usePersistenciaDaReceita } from "./use-persistencia-da-receita"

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

type InsumoComCusto = InsumoDaReceita & { custoPorUnidadeBaseCentavos?: number | null; fatorCorrecao?: number; fatorCoccao?: number }
type SubReceitaComCusto = SubReceitaDaLista & { custoPorRendimentoCentavos?: number | null }

function basePreferidaDoRendimento(unidade: Unidade): "G" | "ML" | "UN" | undefined {
  if (unidade === "KG" || unidade === "G") return "G"
  if (unidade === "L" || unidade === "ML") return "ML"
  if (unidade === "UN") return "UN"
  return undefined
}

/**
 * Cadastro e edição de receita (RF-203, RF-204), no painel desktop do ADR 0038:
 * 1 identificação, 2 itens + rendimento derivado com persistência, 3 nutrição, 4 custo, 5 preparo.
 */
export function FormularioReceita({
  insumos,
  subReceitas,
  inicial,
  id,
  calculoNutricional,
  explicacao,
  rendimentoReal,
}: {
  insumos: InsumoComCusto[]
  subReceitas: SubReceitaComCusto[]
  inicial?: Receita
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  rendimentoReal?: ResumoRendimentoUI | null
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const etapaNaUrl = searchParams.get("etapa")
  const [abaAtiva, setAbaAtiva] = useState<EtapaDaReceita>(() => (ehEtapaDaReceita(etapaNaUrl) ? etapaNaUrl : "identidade"))
  const [form, setForm] = useState<Receita>(
    inicial ?? { nome: "", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [] },
  )
  const [rendimentoManual, setRendimentoManual] = useState(false)
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const nomeDoItem = (item: ItemDaReceita) =>
    insumos.find((i) => i.id === item.insumoId)?.nome ?? subReceitas.find((r) => r.id === item.subReceitaId)?.nome ?? "este item"
  const { salvandoEtapa, statusEtapa, erros, geral, setErros, setGeral, pendente, persistir } = usePersistenciaDaReceita({ id, form, nomeDoItem })

  const temNutricao = Boolean(id)
  const set = (v: Partial<Receita>) => setForm((f) => ({ ...f, ...v }))
  // Após salvar os itens a receita já tem id e a aba de nutrição entra na jornada.
  const proximaAposSalvarItens = etapaSeguinteDaReceita("trabalho", true)
  const proximaDaAba = etapaSeguinteDaReceita(abaAtiva, temNutricao)

  function mudarAba(etapa: EtapaDaReceita) {
    setAbaAtiva(etapa)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("etapa", etapa)
      window.history.replaceState(null, "", `${url.pathname}${url.search}`)
    }
  }

  function continuarDaIdentificacao() {
    const errosIdentidade: { campo: string; mensagem: string }[] = []
    const nomeLimpo = form.nome.trim()
    if (nomeLimpo.length < 2) errosIdentidade.push({ campo: "nome", mensagem: "Informe o nome da receita, com pelo menos 2 letras." })
    else if (nomeLimpo.length > 80) errosIdentidade.push({ campo: "nome", mensagem: "Encurte o nome da receita para até 80 caracteres." })
    if (form.tempoPreparoMin !== null && form.tempoPreparoMin !== undefined && form.tempoPreparoMin < 0) {
      errosIdentidade.push({ campo: "tempoPreparoMin", mensagem: "O tempo de preparo não pode ser negativo." })
    }
    if (form.validadeDias !== null && form.validadeDias !== undefined && form.validadeDias < 0) {
      errosIdentidade.push({ campo: "validadeDias", mensagem: "A validade não pode ser negativa." })
    }
    if (errosIdentidade.length > 0) {
      setErros(errosIdentidade)
      return
    }
    setErros([])
    if (proximaDaAba) mudarAba(proximaDaAba)
  }
  const podeVerCusto = insumos.some((i) => typeof i.custoPorUnidadeBaseCentavos === "number") || subReceitas.some((r) => typeof r.custoPorRendimentoCentavos === "number")
  const estimativa = form.itens.length ? estimarCustoDaReceita(form, insumos, subReceitas) : null
  const rendimentoSugerido = estimarRendimentoDosItens(form.itens, insumos, subReceitas, basePreferidaDoRendimento(form.rendimentoUnidade))
  const rendimentoDesatualizado = Boolean(
    rendimentoSugerido
    && (form.rendimentoQtde !== rendimentoSugerido.rendimentoQtde || form.rendimentoUnidade !== rendimentoSugerido.rendimentoUnidade),
  )

  function aplicarRendimentoSugerido(itens: ItemDaReceita[], sugerido: NonNullable<typeof rendimentoSugerido>) {
    setRendimentoManual(false)
    set({ itens, rendimentoQtde: sugerido.rendimentoQtde, rendimentoUnidade: sugerido.rendimentoUnidade })
  }

  function atualizarItens(itens: ItemDaReceita[]) {
    const sugerido = estimarRendimentoDosItens(itens, insumos, subReceitas, basePreferidaDoRendimento(form.rendimentoUnidade))
    if (!rendimentoManual && sugerido) {
      aplicarRendimentoSugerido(itens, sugerido)
      return
    }
    set({ itens })
  }

  function alterarRendimento(parcial: Partial<Pick<Receita, "rendimentoQtde" | "rendimentoUnidade" | "perdaPercent">>) {
    if ("rendimentoQtde" in parcial || "rendimentoUnidade" in parcial) setRendimentoManual(true)
    set(parcial)
  }

  async function salvarItensEContinuar() {
    const etapa = proximaAposSalvarItens
    const salvo = await persistir({ permanecer: true, etapaSeguinte: etapa ?? undefined })
    if (!salvo || !etapa || !id) return
    mudarAba(etapa)
  }

  async function excluirReceita() {
    if (!id) return
    setExcluindo(true)
    setGeral("")
    try {
      await excluir(`/api/v1/receitas/${id}`)
      router.push("/receitas")
      router.refresh()
    } catch (erro) {
      setConfirmandoExclusao(false)
      setGeral(erro instanceof ErroApi ? erro.message : "Não foi possível excluir a receita.")
      setExcluindo(false)
    }
  }

  const acoes = (
    <VStack gap={2}>
      <Button
        label={id ? "Salvar e sair" : "Salvar receita"}
        variant="primary"
        width="100%"
        isLoading={salvandoEtapa}
        isDisabled={excluindo}
        onClick={() => void persistir({ permanecer: false })}
      />
      {id ? (
        <Button
          label="Excluir receita"
          variant="destructive"
          width="100%"
          isDisabled={salvandoEtapa || excluindo}
          onClick={() => setConfirmandoExclusao(true)}
        />
      ) : null}
      <Button label="Cancelar" variant="ghost" width="100%" href="/receitas" />
    </VStack>
  )

  return (
    <>
    <ConfirmacaoDestrutiva
      aberta={confirmandoExclusao}
      aoFechar={() => setConfirmandoExclusao(false)}
      titulo="Excluir esta receita?"
      descricao="A receita será desativada e sairá das listas ativas. Se estiver em uso por um produto ou outra receita ativa, a exclusão é bloqueada."
      rotuloAcao="Excluir receita"
      carregando={excluindo}
      aoConfirmar={excluirReceita}
    />
    <PainelDeFormulario
      titulo={id ? "Editar receita" : "Nova receita"}
      usarAbas
      abaAtiva={abaAtiva}
      aoMudarAba={(etapa) => { if (ehEtapaDaReceita(etapa)) mudarAba(etapa) }}
      rotuloDaIdentidade={rotuloDaEtapa("identidade", temNutricao)}
      rotuloDoTrabalho={rotuloDaEtapa("trabalho", temNutricao)}
      rotuloDaNutricao={rotuloDaEtapa("nutricao", temNutricao)}
      rotuloDoResumo={rotuloDaEtapa("resumo", temNutricao)}
      rotuloDoCliente={rotuloDaEtapa("cliente", temNutricao)}
      nutricao={id ? (
        <SecaoNutricaoReceita
          id={id}
          itens={form.itens}
          rendimentoQtde={form.rendimentoQtde}
          rendimentoUnidade={form.rendimentoUnidade}
          calculoNutricional={calculoNutricional}
          explicacao={explicacao}
          pendente={pendente}
          rotuloContinuar={proximaDaAba ? rotuloDoContinuar(proximaDaAba) : undefined}
          onContinuar={proximaDaAba ? () => mudarAba(proximaDaAba) : undefined}
        />
      ) : undefined}
      erros={erros.length || geral ? <ResumoDeErros erros={erros} geral={geral} /> : null}
      identidade={
        <>
          <Heading level={2}>{rotuloDaEtapa("identidade", temNutricao)}</Heading>
          <Text type="supporting">Comece pelo nome e dados básicos; depois monte os itens da receita.</Text>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
            <TextInput id={idDoCampo("nome")} label="Nome" isRequired autoComplete="off" value={form.nome} onChange={(nome) => set({ nome })} status={statusDoCampo(erros, "nome")} />
            <NumberInput
              id={idDoCampo("tempoPreparoMin")} label="Tempo de preparo (min)" isOptional isIntegerOnly
              value={form.tempoPreparoMin ?? null} onChange={(tempoPreparoMin) => set({ tempoPreparoMin })}
              status={statusDoCampo(erros, "tempoPreparoMin") ?? (form.tempoPreparoMin !== null && form.tempoPreparoMin !== undefined && form.tempoPreparoMin < 0 ? { type: "error", message: "O tempo de preparo não pode ser negativo." } : undefined)}
            />
            <NumberInput
              id={idDoCampo("validadeDias")} label="Validade (dias)" isOptional isIntegerOnly
              value={form.validadeDias ?? null} onChange={(validadeDias) => set({ validadeDias })}
              status={statusDoCampo(erros, "validadeDias") ?? (form.validadeDias !== null && form.validadeDias !== undefined && form.validadeDias < 0 ? { type: "error", message: "A validade não pode ser negativa." } : undefined)}
            />
            <Switch label="Receita ativa" value={form.ativo} onChange={(ativo) => set({ ativo })} />
          </section>
          {proximaDaAba ? (
            <Button label={rotuloDoContinuar(proximaDaAba)} variant="primary" onClick={continuarDaIdentificacao} />
          ) : null}
        </>
      }
      trabalho={
        <>
          {id && rendimentoReal ? <AvisoRendimentoReal receitaId={id} resumo={rendimentoReal} /> : null}
        <SecaoTrabalhoReceita
          insumos={insumos}
          subReceitas={subReceitas}
          itens={form.itens}
          rendimentoQtde={form.rendimentoQtde}
          rendimentoUnidade={form.rendimentoUnidade}
          perdaPercent={form.perdaPercent}
          rendimentoSugerido={rendimentoSugerido}
          rendimentoDesatualizado={rendimentoDesatualizado}
          erros={erros}
          salvandoEtapa={salvandoEtapa}
          statusEtapa={statusEtapa}
          temId={Boolean(id)}
          pendente={pendente}
          rotuloSalvarEContinuar={proximaAposSalvarItens ? `Salvar itens e ${rotuloDoContinuar(proximaAposSalvarItens).toLowerCase()}` : "Salvar itens"}
          onChangeItens={atualizarItens}
          onChangeRendimento={alterarRendimento}
          onAplicarRendimentoSugerido={() => rendimentoSugerido && aplicarRendimentoSugerido(form.itens, rendimentoSugerido)}
          onSalvarItensEContinuar={() => void salvarItensEContinuar()}
        />
        </>
      }
      resumo={
        <VStack gap={3}>
          <ResumoDaReceita estimativa={estimativa} quantidadeDeItens={form.itens.length} podeVerCusto={podeVerCusto} acoes={acoes} />
          {proximaDaAba ? (
            <Button label={rotuloDoContinuar(proximaDaAba)} variant="secondary" width="100%" onClick={() => mudarAba(proximaDaAba)} />
          ) : null}
        </VStack>
      }
      cliente={
        <>
          <Heading level={2}>{rotuloDaEtapa("cliente", temNutricao)}</Heading>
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
          <Button
            label={id ? "Salvar e sair" : "Salvar receita"}
            variant="primary"
            isLoading={salvandoEtapa}
            isDisabled={excluindo}
            onClick={() => void persistir({ permanecer: false })}
          />
        </>
      }
    />
    </>
  )
}
