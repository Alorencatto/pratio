"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

import { idDoCampo, statusDoCampo } from "@/components/comuns/erros-de-campo"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import { SeletorDeCliente, type ClienteSelecionado } from "@/components/comuns/seletor-de-cliente"
import { ROTULO_TIPO_PRODUTO } from "@/lib/domain/rotulos"
import { validarMargemAlvo } from "@/lib/domain/preco"
import type { TipoProduto } from "@/lib/generated/prisma/enums"
import { ErroApi, excluir, postar } from "@/lib/http/cliente"

import type { ItemDeComposicao, OpcaoDeComposicao } from "./composicao"
import { ComposicaoDoProduto } from "./composicao-do-produto"
import {
  ehEtapaDoProduto,
  etapaSeguinteDoProduto,
  rotuloDaEtapaDoProduto,
  rotuloDoContinuarDoProduto,
  type EtapaDoProduto,
} from "./etapas-do-produto"
import { ResumoAlergenicos, type ResumoAlergenicosProdutoData } from "./resumo-alergenicos"
import { ResumoDoPreco, type SimulacaoDePreco } from "./resumo-do-preco"
import type { CalculoNutricionalProduto, ExplicacaoNutricional } from "./resumo-nutricional-produto"
import { SecaoNutricionalProduto } from "./secao-nutricional-produto"
import { usePersistenciaDoProduto } from "./use-persistencia-do-produto"

interface Form {
  nome: string
  descricao?: string
  tipo: TipoProduto
  categoriaId: string | null
  clienteId?: string | null
  /** Só para hidratar o seletor na edição; não vai na API. */
  clienteNome?: string
  clienteTelefone?: string
  rotuloUnidadeVenda: string
  tempoPreparoMin?: number | null
  validadeDias?: number | null
  margemAlvoPercent?: number
  precoVendaCentavos?: number
  ativo: boolean
  exigeValidade?: boolean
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
 * Cadastro e edição de produto (RF-201, RF-205), jornada guiada como receitas (ADR 0050).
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
  temNutricao = false,
  marca,
}: {
  opcoes: OpcaoDeComposicao[]
  categorias: { id: string; nome: string }[]
  inicial?: Form
  id?: string
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  resumoAlergenicos?: ResumoAlergenicosProdutoData | null
  bloqueiosDoRotulo?: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> } | null
  temNutricao?: boolean
  marca?: { logoUrl: string | null; nomeNegocio: string; corPrimaria: string | null; timezone: string }
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const etapaNaUrl = searchParams.get("etapa")
  const [abaAtiva, setAbaAtiva] = useState<EtapaDoProduto>(() => {
    if (!ehEtapaDoProduto(etapaNaUrl)) return "identidade"
    if (etapaNaUrl === "nutricao" && !temNutricao) return "identidade"
    if (etapaNaUrl === "rotulo" && !id) return "trabalho"
    return etapaNaUrl
  })
  const [form, setForm] = useState<Form>(
    inicial ?? { nome: "", tipo: "OUTRO", categoriaId: null, clienteId: null, rotuloUnidadeVenda: "un", ativo: true, itens: [] },
  )
  const [clienteSelecionado, setClienteSelecionado] = useState<ClienteSelecionado | null>(
    inicial?.clienteId && inicial.clienteNome
      ? { id: inicial.clienteId, nome: inicial.clienteNome, telefone: inicial.clienteTelefone }
      : null,
  )
  const [opcoesConhecidas, setOpcoesConhecidas] = useState(opcoes)
  const [simulacao, setSimulacao] = useState<SimulacaoDePreco | null>(null)
  const [avisoSimulacao, setAvisoSimulacao] = useState("")
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const set = (v: Partial<Form>) => setForm((f) => ({ ...f, ...v }))
  const nomeDoItem = (item: ItemDeComposicao) =>
    opcoesConhecidas.find((o) => o.id === (item.insumoId ?? item.receitaId))?.nome ?? "este item"
  const { salvando, erros, geral, setGeral, persistir } = usePersistenciaDoProduto({
    id,
    form,
    nomeDoItem,
    taxaPagamentoPercent: simulacao?.taxaPagamentoPercent,
    impostoPercent: simulacao?.impostoPercent,
  })
  // Nutrição só com módulo; rótulo só após existir id.
  const temNutricaoNaJornada = temNutricao
  const temRotuloNaJornada = Boolean(id)
  const opcoesEtapa = { temNutricao: temNutricaoNaJornada, temRotulo: temRotuloNaJornada }
  const proxima = etapaSeguinteDoProduto(abaAtiva, opcoesEtapa)
  const proximaAposSalvarComposicao = etapaSeguinteDoProduto("trabalho", { temNutricao: temNutricaoNaJornada, temRotulo: true })

  function mudarAba(etapa: EtapaDoProduto) {
    setAbaAtiva(etapa)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("etapa", etapa)
      window.history.replaceState(null, "", `${url.pathname}${url.search}`)
    }
  }

  useEffect(() => {
    const validos = form.itens.filter((i) => i.quantidade > 0)
    if (!validos.length) return
    if (form.margemAlvoPercent !== undefined && validarMargemAlvo(form.margemAlvoPercent, 0, 0) !== null) return
    if (form.precoVendaCentavos !== undefined && form.precoVendaCentavos < 0) return
    const timer = setTimeout(async () => {
      try {
        setSimulacao(await postar<SimulacaoDePreco>("/api/v1/produtos/simular-preco", {
          itens: validos, tempoPreparoMin: form.tempoPreparoMin, margemAlvoPercent: form.margemAlvoPercent, precoVendaCentavos: form.precoVendaCentavos,
        }))
        setAvisoSimulacao("")
      } catch (e) {
        const mensagem = e instanceof Error ? e.message : ""
        setAvisoSimulacao(
          mensagem && !mensagem.toLowerCase().includes("inesperado")
            ? mensagem
            : "Não foi possível calcular o preço agora. Tente de novo.",
        )
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [form.itens, form.tempoPreparoMin, form.margemAlvoPercent, form.precoVendaCentavos])

  const temItens = form.itens.some((i) => i.quantidade > 0)
  const simulacaoAtual = temItens ? simulacao : null

  async function salvarComposicaoEContinuar() {
    const etapa = proximaAposSalvarComposicao
    const salvo = await persistir({ permanecer: true, etapaSeguinte: etapa ?? undefined })
    if (!salvo || !etapa) return
    if (id) mudarAba(etapa)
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
      <Button label={id ? "Salvar e sair" : "Salvar produto"} variant="primary" width="100%" isLoading={salvando} isDisabled={excluindo} onClick={() => void persistir({ permanecer: false })} />
      {id ? <Button label="Excluir produto" variant="destructive" width="100%" isDisabled={salvando || excluindo} onClick={() => setConfirmandoExclusao(true)} /> : null}
      <Button label="Cancelar" variant="ghost" width="100%" href="/produtos" />
    </VStack>
  )

  return (<>
    <ConfirmacaoDestrutiva aberta={confirmandoExclusao} aoFechar={() => setConfirmandoExclusao(false)}
      titulo="Excluir este produto?" descricao="O produto será desativado e sairá das listas ativas. Seu histórico será preservado."
      rotuloAcao="Excluir produto" carregando={excluindo} aoConfirmar={excluirProduto} />
    <PainelDeFormulario
      titulo={id ? "Editar produto" : "Novo produto"} usarAbas abaAtiva={abaAtiva}
      aoMudarAba={(etapa) => { if (ehEtapaDoProduto(etapa)) mudarAba(etapa) }}
      rotuloDaIdentidade={rotuloDaEtapaDoProduto("identidade", opcoesEtapa)} rotuloDoTrabalho={rotuloDaEtapaDoProduto("trabalho", opcoesEtapa)}
      rotuloDaNutricao={rotuloDaEtapaDoProduto("nutricao", opcoesEtapa)} rotuloDoRotulo={rotuloDaEtapaDoProduto("rotulo", opcoesEtapa)}
      rotuloDoResumo={rotuloDaEtapaDoProduto("resumo", opcoesEtapa)} rotuloDoCliente={rotuloDaEtapaDoProduto("cliente", opcoesEtapa)}
      nutricao={temNutricaoNaJornada ? (
        <VStack gap={3}>
          <SecaoNutricionalProduto
            id={id} celular={false} calculo={calculoNutricional ?? null} explicacao={explicacao ?? null}
            bloqueios={bloqueiosDoRotulo ?? null} itens={form.itens} porcoes={form.porcoesPorEmbalagem}
            peso={form.pesoLiquidoG} porcao={form.porcaoQuantidade} unidade={form.porcaoUnidade}
            porcoesEmbalagem={form.porcoesPorEmbalagem} medida={form.medidaCaseira} exibir={form.exibirNutricional}
            set={set} nomeProduto={form.nome || "Produto"} logoUrl={marca?.logoUrl} nomeNegocio={marca?.nomeNegocio}
            corPrimaria={marca?.corPrimaria} validadeDias={form.validadeDias} timezone={marca?.timezone}
          />
          {proxima ? <Button label={rotuloDoContinuarDoProduto(proxima)} variant="primary" onClick={() => mudarAba(proxima)} /> : null}
        </VStack>
      ) : undefined}
      rotulo={temRotuloNaJornada ? (
        <ResumoAlergenicos
          produtoId={id!}
          dados={resumoAlergenicos ?? null}
          rotuloContinuar={proxima ? rotuloDoContinuarDoProduto(proxima) : undefined}
          onContinuar={proxima ? () => mudarAba(proxima) : undefined}
        />
      ) : undefined}
      erros={erros.length || geral ? <ResumoDeErros erros={erros} geral={geral} /> : null}
      identidade={
        <>
          <Heading level={2}>{rotuloDaEtapaDoProduto("identidade", opcoesEtapa)}</Heading>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
            <TextInput id={idDoCampo("nome")} label="Nome" isRequired autoComplete="off" value={form.nome} onChange={(nome) => set({ nome })} status={statusDoCampo(erros, "nome")} />
            <Selector label="Tipo" value={form.tipo} onChange={(tipo) => tipo && set({ tipo: tipo as TipoProduto })} options={TIPOS_PRODUTO.map((v) => ({ value: v, label: ROTULO_TIPO_PRODUTO[v] }))} />
            <Selector label="Categoria" isOptional value={form.categoriaId} onChange={(categoriaId) => set({ categoriaId })} options={categorias.map((c) => ({ value: c.id, label: c.nome }))} emptyText="Nenhuma categoria cadastrada." status={statusDoCampo(erros, "categoriaId")} hasClear />
            <TextInput id={idDoCampo("rotuloUnidadeVenda")} label="Unidade vendida" description="Ex.: un, fatia, pote" value={form.rotuloUnidadeVenda} onChange={(rotuloUnidadeVenda) => set({ rotuloUnidadeVenda })} status={statusDoCampo(erros, "rotuloUnidadeVenda")} />
          </section>
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-3">
            <NumberInput
              id={idDoCampo("validadeDias")} label="Validade (dias)" isOptional isIntegerOnly
              value={form.validadeDias ?? null} onChange={(validadeDias) => set({ validadeDias })}
              status={statusDoCampo(erros, "validadeDias") ?? (form.validadeDias !== null && form.validadeDias !== undefined && form.validadeDias < 0 ? { type: "error", message: "A validade não pode ser negativa." } : undefined)}
            />
            <CheckboxInput label="Exigir validade no estoque" value={form.exigeValidade ?? false} onChange={(exigeValidade) => set({ exigeValidade })} />
            <Switch label="Produto ativo" value={form.ativo} onChange={(ativo) => set({ ativo })} />
          </section>
          <SeletorDeCliente
            label="Cliente (produto personalizado)"
            description="Deixe vazio para um produto genérico. Personalizados ficam fora do cardápio."
            isOptional
            value={clienteSelecionado}
            erros={erros}
            onChange={(cliente) => {
              setClienteSelecionado(cliente)
              set({ clienteId: cliente?.id ?? null })
            }}
          />
          {clienteSelecionado ? (
            <Text size="sm">
              <Link href={`/clientes/${clienteSelecionado.id}`}>{clienteSelecionado.nome}</Link>
            </Text>
          ) : null}
          {proxima ? <Button label={rotuloDoContinuarDoProduto(proxima)} variant="primary" onClick={() => mudarAba(proxima)} /> : null}
        </>
      }
      trabalho={
        <ComposicaoDoProduto
          titulo={rotuloDaEtapaDoProduto("trabalho", opcoesEtapa)}
          opcoesIniciais={opcoesConhecidas}
          itens={form.itens}
          onChange={(itens) => set({ itens })}
          onOpcaoConhecida={(opcao) => setOpcoesConhecidas((atuais) => (atuais.some((o) => o.id === opcao.id) ? atuais : [...atuais, opcao]))}
          tempoPreparoMin={form.tempoPreparoMin ?? 0}
          onTempoPreparo={(tempoPreparoMin) => set({ tempoPreparoMin })}
          erros={erros}
          rotuloContinuar={proximaAposSalvarComposicao ? `Salvar composição e ${rotuloDoContinuarDoProduto(proximaAposSalvarComposicao).toLowerCase()}` : "Salvar composição"}
          salvandoContinuar={salvando}
          onContinuar={() => void salvarComposicaoEContinuar()}
        />
      }
      resumo={
        <>
          {avisoSimulacao ? <Banner status="warning" title="Cálculo indisponível" description={avisoSimulacao} collapsible={false} /> : null}
          <ResumoDoPreco
            titulo={rotuloDaEtapaDoProduto("resumo", opcoesEtapa)}
            simulacao={simulacaoAtual}
            calculando={temItens && !simulacao && !avisoSimulacao}
            margemAlvoPercent={form.margemAlvoPercent ?? 40}
            onMargemAlvo={(margemAlvoPercent) => set({ margemAlvoPercent })}
            precoVendaCentavos={form.precoVendaCentavos}
            onPrecoVenda={(precoVendaCentavos) => set({ precoVendaCentavos })}
            erros={erros}
            acoes={acoes}
            rotuloContinuar={proxima ? rotuloDoContinuarDoProduto(proxima) : undefined}
            onContinuar={proxima ? () => mudarAba(proxima) : undefined}
          />
        </>
      }
      cliente={
        <>
          <Heading level={2}>{rotuloDaEtapaDoProduto("cliente", opcoesEtapa)}</Heading>
          <TextArea id={idDoCampo("descricao")} label="Descrição" isOptional description="Aparece no cardápio e nos detalhes do produto. Até 500 caracteres." value={form.descricao ?? ""} onChange={(descricao) => set({ descricao })} status={statusDoCampo(erros, "descricao")} />
          <Banner status="info" title="Foto do produto" description="O envio de foto será liberado em uma próxima entrega." collapsible={false} />
          <Button label={id ? "Salvar e sair" : "Salvar produto"} variant="primary" isLoading={salvando} isDisabled={excluindo} onClick={() => void persistir({ permanecer: false })} />
        </>
      }
    />
  </>)
}
