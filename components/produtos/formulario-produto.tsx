"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { errosDaApi, idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import { ROTULO_TIPO_PRODUTO } from "@/lib/domain/rotulos"
import type { TipoProduto } from "@/lib/generated/prisma/enums"
import { ErroApi, atualizar, excluir, postar } from "@/lib/http/cliente"

import type { ItemDeComposicao, OpcaoDeComposicao } from "./composicao"
import { ComposicaoDoProduto } from "./composicao-do-produto"
import { ResumoAlergenicos, type ResumoAlergenicosProdutoData } from "./resumo-alergenicos"
import { ResumoDoPreco, type SimulacaoDePreco } from "./resumo-do-preco"
import type { CalculoNutricionalProduto, ExplicacaoNutricional } from "./resumo-nutricional-produto"
import { SecaoNutricionalProduto } from "./secao-nutricional-produto"
import { traduzirCampoDoProduto, validarProduto } from "./validacao-produto"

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
  itens: ItemDeComposicao[]
}

const TIPOS_PRODUTO: TipoProduto[] = ["MARMITA", "DOCE", "SALGADO", "BEBIDA", "KIT", "OUTRO"]

/**
 * Cadastro e edição de produto (RF-201, RF-205), no painel desktop do ADR 0038:
 * 1 identidade, 2 composição, 3 custo e preço ao lado com Salvar, 4 o que o cliente vê abaixo.
 */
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
  opcoes: OpcaoDeComposicao[]
  categorias: { id: string; nome: string }[]
  inicial?: Form
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  resumoAlergenicos?: ResumoAlergenicosProdutoData | null
  bloqueiosDoRotulo?: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> } | null
}) {
  const router = useRouter()
  const [form, setForm] = useState<Form>(
    inicial ?? { nome: "", tipo: "OUTRO", categoriaId: null, rotuloUnidadeVenda: "un", ativo: true, itens: [] },
  )
  const [simulacao, setSimulacao] = useState<SimulacaoDePreco | null>(null)
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")
  const [avisoSimulacao, setAvisoSimulacao] = useState("")
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const set = (v: Partial<Form>) => setForm((f) => ({ ...f, ...v }))
  const nomeDoItem = (item: ItemDeComposicao) =>
    opcoes.find((o) => o.id === (item.insumoId ?? item.receitaId))?.nome ?? "este item"

  useEffect(() => {
    const validos = form.itens.filter((i) => i.quantidade > 0)
    if (!validos.length) return
    const timer = setTimeout(async () => {
      try {
        setSimulacao(
          await postar<SimulacaoDePreco>("/api/v1/produtos/simular-preco", {
            itens: validos,
            tempoPreparoMin: form.tempoPreparoMin,
            margemAlvoPercent: form.margemAlvoPercent,
            precoVendaCentavos: form.precoVendaCentavos,
          }),
        )
        setAvisoSimulacao("")
      } catch (e) {
        setAvisoSimulacao(e instanceof Error ? e.message : "Não foi possível calcular o preço agora.")
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [form.itens, form.tempoPreparoMin, form.margemAlvoPercent, form.precoVendaCentavos])

  const temItens = form.itens.some((i) => i.quantidade > 0)
  const simulacaoAtual = temItens ? simulacao : null

  async function salvar() {
    const locais = validarProduto(form, nomeDoItem)
    setGeral("")
    setErros(locais)
    if (locais.length) return
    setSalvando(true)
    try {
      if (id) await atualizar(`/api/v1/produtos/${id}`, form)
      else await postar("/api/v1/produtos", form)
      router.push("/produtos")
      router.refresh()
    } catch (e) {
      const r = errosDaApi(e, traduzirCampoDoProduto, { NOME_EM_USO: "nome", PRODUTO_DUPLICADO: "nome" })
      setErros(r.erros)
      setGeral(r.geral)
    } finally {
      setSalvando(false)
    }
  }

  async function excluirProduto() {
    if (!id || excluindo) return
    setExcluindo(true)
    setGeral("")
    try {
      await excluir(`/api/v1/produtos/${id}`)
      router.push("/produtos")
      router.refresh()
    } catch (erro) {
      setConfirmandoExclusao(false)
      setGeral(erro instanceof ErroApi ? erro.message : "Não foi possível excluir o produto.")
      setExcluindo(false)
    }
  }

  const acoes = (
    <VStack gap={2}>
      <Button label={id ? "Salvar alterações" : "Salvar produto"} variant="primary" width="100%" isLoading={salvando} isDisabled={excluindo} onClick={salvar} />
      {id ? <Button label="Excluir produto" variant="destructive" width="100%"
        isDisabled={salvando || excluindo} onClick={() => setConfirmandoExclusao(true)} /> : null}
      <Button label="Cancelar" variant="ghost" width="100%" href="/produtos" />
    </VStack>
  )

  return (<>
    <ConfirmacaoDestrutiva aberta={confirmandoExclusao} aoFechar={() => setConfirmandoExclusao(false)}
      titulo="Excluir este produto?" descricao="O produto será desativado e sairá das listas ativas. Seu histórico será preservado."
      rotuloAcao="Excluir produto" carregando={excluindo} aoConfirmar={excluirProduto} />
    <PainelDeFormulario
      titulo={id ? "Editar produto" : "Novo produto"}
      usarAbas
      nutricao={<SecaoNutricionalProduto id={id} celular={false} calculo={calculoNutricional ?? null} explicacao={explicacao ?? null} bloqueios={bloqueiosDoRotulo ?? null} itens={form.itens} porcoes={form.porcoesPorEmbalagem} peso={form.pesoLiquidoG} porcao={form.porcaoQuantidade} unidade={form.porcaoUnidade} porcoesEmbalagem={form.porcoesPorEmbalagem} medida={form.medidaCaseira} exibir={form.exibirNutricional} set={set} />}
      erros={erros.length || geral ? <ResumoDeErros erros={erros} geral={geral} /> : null}
      identidade={
        <>
          <Heading level={2}>1. Identificação</Heading>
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
            <Selector
              label="Tipo"
              value={form.tipo}
              onChange={(tipo) => tipo && set({ tipo: tipo as TipoProduto })}
              options={TIPOS_PRODUTO.map((v) => ({ value: v, label: ROTULO_TIPO_PRODUTO[v] }))}
            />
            <Selector
              label="Categoria"
              isOptional
              value={form.categoriaId}
              onChange={(categoriaId) => set({ categoriaId })}
              options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
              emptyText="Nenhuma categoria cadastrada."
              status={statusDoCampo(erros, "categoriaId")}
              hasClear
            />
            <TextInput
              id={idDoCampo("rotuloUnidadeVenda")}
              label="Unidade vendida"
              description="Ex.: un, fatia, pote"
              value={form.rotuloUnidadeVenda}
              onChange={(rotuloUnidadeVenda) => set({ rotuloUnidadeVenda })}
              status={statusDoCampo(erros, "rotuloUnidadeVenda")}
            />
          </section>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-3">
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
            <Switch label="Produto ativo" value={form.ativo} onChange={(ativo) => set({ ativo })} />
          </section>
        </>
      }
      rotuloDoTrabalho="Composição"
      trabalho={
        <ComposicaoDoProduto
          opcoes={opcoes}
          itens={form.itens}
          onChange={(itens) => set({ itens })}
          tempoPreparoMin={form.tempoPreparoMin ?? 0}
          onTempoPreparo={(tempoPreparoMin) => set({ tempoPreparoMin })}
          erros={erros}
        />
      }
      rotuloDoResumo="Custo e preço"
      resumo={
        <>
          {avisoSimulacao ? <Banner status="warning" title="Cálculo indisponível" description={avisoSimulacao} collapsible={false} /> : null}
          <ResumoDoPreco
            simulacao={simulacaoAtual}
            calculando={temItens && !simulacao && !avisoSimulacao}
            margemAlvoPercent={form.margemAlvoPercent ?? 40}
            onMargemAlvo={(margemAlvoPercent) => set({ margemAlvoPercent })}
            precoVendaCentavos={form.precoVendaCentavos}
            onPrecoVenda={(precoVendaCentavos) => set({ precoVendaCentavos })}
            erros={erros}
            acoes={acoes}
          />
        </>
      }
      cliente={
        <>
          <Heading level={2}>4. O que o cliente vê</Heading>
          <TextArea
            id={idDoCampo("descricao")}
            label="Descrição"
            isOptional
            description="Aparece na vitrine e no cardápio. Até 500 caracteres."
            value={form.descricao ?? ""}
            onChange={(descricao) => set({ descricao })}
            status={statusDoCampo(erros, "descricao")}
          />
          <Banner status="info" title="Foto do produto" description="O envio de foto chega com a vitrine com fotos (#102)." collapsible={false} />
          {id ? <ResumoAlergenicos produtoId={id} dados={resumoAlergenicos ?? null} /> : null}
        </>
      }
    />
  </>)
}
