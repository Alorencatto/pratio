"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"

import type { DadosDoLote } from "@/components/estoque/campos-do-lote"
import { detalhesDeDivergencia, type DetalheDivergencia } from "@/lib/domain/divergencia-de-estoque"
import { sugerirLotesDosItens } from "@/lib/domain/lote-producao"
import { ErroApi, atualizar, aplicarParcial, postar } from "@/lib/http/cliente"
import type { LoteDaOrdem, OrdemDeProducaoData } from "@/lib/services/ordens-producao"

import { PreparoPorReceita } from "../preparo-por-receita"
import { AtalhoSair } from "./atalho-sair"
import { CabecalhoModoFoco } from "./cabecalho-modo-foco"
import { CartoesDoModoFoco } from "./cartoes-do-modo-foco"
import { DialogosDoModoFoco } from "./dialogos-do-modo-foco"
import { RendimentosDoDia } from "./rendimentos-do-dia"
import type { EntradaRapidaDeSaldo } from "./dialogo-divergencia"
import { aplicarQuantidades, fundirComOrdem, mensagemDeFalha } from "./utilitarios-tela-modo-foco"
import { useRendimentosDoDia } from "./use-rendimentos-do-dia"
import type { DadosDoModoFoco, ItemDoModoFoco } from "./tipos"

type MarcacaoSalva = { quantidadeProduzida: number }

/**
 * Modo foco de um dia: cartões grandes, −/+, ficha e conclusão com baixa (#150, #195, #196).
 * Esc e "Sair" voltam à Produção no mesmo dia.
 */
export function TelaModoFoco({ dados }: { dados: DadosDoModoFoco }) {
  const router = useRouter()
  const [itens, setItens] = useState(dados.itens)
  const [ordemId, setOrdemId] = useState(dados.ordemId)
  const [ordemConcluida, setOrdemConcluida] = useState(dados.ordemConcluida)
  const [ocupados, setOcupados] = useState<Record<string, boolean>>({})
  const [erros, setErros] = useState<Record<string, string | null>>({})
  const [tentativas, setTentativas] = useState<Record<string, number>>({})
  const [fichaProdutoId, setFichaProdutoId] = useState<string | null>(null)
  const [confirmandoBaixa, setConfirmandoBaixa] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const [baixando, setBaixando] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [lotesPorProduto, setLotesPorProduto] = useState<Record<string, DadosDoLote>>({})
  const [divergencias, setDivergencias] = useState<DetalheDivergencia[]>([])
  const [erroDivergencia, setErroDivergencia] = useState<string | null>(null)
  const [lotesDoDia, setLotesDoDia] = useState<LoteDaOrdem[]>(dados.lotesIniciais ?? [])
  const [etiquetasAbertas, setEtiquetasAbertas] = useState(false)
  const rendimentos = useRendimentosDoDia({
    data: dados.data,
    ordemId,
    esperados: dados.rendimentosEsperados,
    itens,
    aoFalhar: setErroGeral,
  })

  const diaLivre = itens.length === 0
  const itemDaFicha = itens.find((item) => item.produtoId === fichaProdutoId)

  async function garantirOrdem(quantidades: ReadonlyMap<string, number>): Promise<{
    id: string
    itens: ItemDoModoFoco[]
  }> {
    let id = ordemId
    let atuais = itens
    if (!id || atuais.some((item) => !item.itemOrdemId)) {
      const ordem = await postar<OrdemDeProducaoData>("/api/v1/producao/ordens", {
        data: dados.data,
        incluirPendentes: dados.incluirPendentes,
      })
      id = ordem.id
      atuais = aplicarQuantidades(fundirComOrdem(atuais, ordem), quantidades)
      setOrdemId(id)
      setItens(atuais)
    }
    return { id: id!, itens: atuais }
  }

  async function salvarComEstoque(
    quantidades: ReadonlyMap<string, number>,
    concluir: boolean,
    opcoes: {
      lotes?: Record<string, DadosDoLote>
      registrarDivergencia?: boolean
      entradasRapidas?: EntradaRapidaDeSaldo[]
    } = {},
  ) {
    const { id, itens: atuais } = await garantirOrdem(quantidades)
    const itensDoCorpo = atuais
      .filter((item) => item.itemOrdemId)
      .map((item) => {
        const quantidade = quantidades.get(item.produtoId) ?? item.quantidadeProduzida
        const lote = opcoes.lotes?.[item.produtoId]
        return {
          id: item.itemOrdemId!,
          quantidade,
          ...(concluir && item.estocavel && quantidade > 0 && lote
            ? {
                ...(lote.validade ? { validade: lote.validade } : {}),
                ...(lote.codigoLote ? { codigoLote: lote.codigoLote } : {}),
              }
            : {}),
        }
      })
    const atualizada = await aplicarParcial<OrdemDeProducaoData>(
      `/api/v1/producao/ordens/${id}/itens`,
      {
        concluir,
        ...(concluir && opcoes.registrarDivergencia ? { registrarDivergencia: true } : {}),
        ...(concluir && opcoes.entradasRapidas?.length ? { entradasRapidas: opcoes.entradasRapidas } : {}),
        itens: itensDoCorpo,
      },
    )
    setItens((anteriores) => aplicarQuantidades(fundirComOrdem(anteriores, atualizada), quantidades))
    if (atualizada.status === "CONCLUIDA") setOrdemConcluida(true)
    return atualizada
  }

  async function aplicarQuantidade(produtoId: string, proxima: number) {
    const anterior = itens.find((item) => item.produtoId === produtoId)?.quantidadeProduzida ?? 0
    setItens((atuais) =>
      atuais.map((item) => (item.produtoId === produtoId ? { ...item, quantidadeProduzida: proxima } : item)),
    )
    setOcupados((o) => ({ ...o, [produtoId]: true }))
    setErros((e) => ({ ...e, [produtoId]: null }))
    setTentativas((t) => ({ ...t, [produtoId]: proxima }))
    setErroGeral(null)

    try {
      if (dados.comEstoque) {
        const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
        mapa.set(produtoId, proxima)
        await salvarComEstoque(mapa, false)
      } else {
        const planejada = itens.find((item) => item.produtoId === produtoId)!.quantidadePlanejada
        await atualizar<MarcacaoSalva>("/api/v1/producao/marcacoes", {
          data: dados.data,
          produtoId,
          quantidade: proxima,
          quantidadePlanejada: planejada,
          confirmarAcimaDoPlanejado: false,
        })
      }
    } catch (falha) {
      setItens((atuais) =>
        atuais.map((item) => (item.produtoId === produtoId ? { ...item, quantidadeProduzida: anterior } : item)),
      )
      setErros((e) => ({
        ...e,
        [produtoId]: mensagemDeFalha(falha, "Não foi possível salvar. Tente de novo."),
      }))
    } finally {
      setOcupados((o) => ({ ...o, [produtoId]: false }))
    }
  }

  async function abrirConclusao() {
    setErroGeral(null)
    setPreparando(true)
    try {
      const quantidades = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      const { itens: atuais } = await garantirOrdem(quantidades)
      setLotesPorProduto(sugerirLotesDosItens(dados.data, atuais))
      setConfirmandoBaixa(true)
    } catch (falha) {
      setErroGeral(mensagemDeFalha(falha, "Não foi possível preparar a conclusão. Tente de novo."))
    } finally {
      setPreparando(false)
    }
  }

  function finalizarConclusao(atualizada: OrdemDeProducaoData) {
    setConfirmandoBaixa(false)
    setDivergencias([])
    setErroDivergencia(null)
    if (atualizada.lotes?.length) {
      setLotesDoDia(atualizada.lotes)
      setEtiquetasAbertas(true)
    }
  }

  async function tratarFalhaDeConclusao(falha: unknown) {
    if (falha instanceof ErroApi && falha.code === "SALDO_INSUFICIENTE") {
      const detalhes = detalhesDeDivergencia(falha.details)
      if (detalhes.length) {
        setDivergencias(detalhes)
        setErroDivergencia(null)
        setConfirmandoBaixa(false)
        return
      }
    }
    setErroGeral(mensagemDeFalha(falha, "Não foi possível concluir o dia. Tente de novo."))
  }

  async function concluirDia(registrarDivergencia = false) {
    setBaixando(true)
    setErroGeral(null)
    try {
      if (rendimentos.temValor) await rendimentos.registrar()
      const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      const atualizada = await salvarComEstoque(mapa, true, {
        lotes: lotesPorProduto,
        registrarDivergencia,
      })
      finalizarConclusao(atualizada)
      router.refresh()
    } catch (falha) {
      await tratarFalhaDeConclusao(falha)
    } finally {
      setBaixando(false)
    }
  }

  async function corrigirSaldo(entradas: EntradaRapidaDeSaldo[]) {
    setBaixando(true)
    setErroDivergencia(null)
    try {
      const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      const atualizada = await salvarComEstoque(mapa, true, {
        lotes: lotesPorProduto,
        entradasRapidas: entradas,
      })
      finalizarConclusao(atualizada)
      router.refresh()
    } catch (falha) {
      if (falha instanceof ErroApi && falha.code === "SALDO_INSUFICIENTE") {
        const detalhes = detalhesDeDivergencia(falha.details)
        if (detalhes.length) {
          setDivergencias(detalhes)
          setErroDivergencia(falha.message)
          return
        }
      }
      setErroDivergencia(mensagemDeFalha(falha, "Não foi possível corrigir o saldo. Tente de novo."))
    } finally {
      setBaixando(false)
    }
  }

  if (diaLivre) {
    return (
      <VStack gap={5} padding={5} className="pratio-modo-foco">
        <AtalhoSair href={dados.voltarHref} />
        <EmptyState
          title="Dia livre"
          description="Não há produtos planejados para este dia."
          actions={<Button label="Voltar à produção" href={dados.voltarHref} variant="primary" size="lg" />}
        />
      </VStack>
    )
  }

  return (
    <VStack gap={5} padding={5} className="pratio-modo-foco">
      <AtalhoSair href={dados.voltarHref} />
      <CabecalhoModoFoco data={dados.data} comEstoque={dados.comEstoque} voltarHref={dados.voltarHref} />

      {erroGeral ? <Banner status="error" title={erroGeral} collapsible={false} /> : null}
      {ordemConcluida ? <Banner status="success" title="Dia concluído" description="A ordem deste dia já foi baixada no estoque." collapsible={false} endContent={lotesDoDia.length > 0 ? <Button label="Etiquetas do dia" variant="secondary" size="sm" onClick={() => setEtiquetasAbertas(true)} /> : undefined} /> : null}
      <RendimentosDoDia esperados={dados.rendimentosEsperados} valores={rendimentos.valores} somenteLeitura={ordemConcluida} salvando={rendimentos.salvando} aoAlterar={rendimentos.alterar} aoRegistrar={() => void rendimentos.registrar().catch(() => undefined)} />
      {dados.preparos.length > 0 ? <PreparoPorReceita preparos={dados.preparos} titulo="Preparo do dia" /> : null}
      <CartoesDoModoFoco itens={itens} ocupados={ocupados} erros={erros} tentativas={tentativas} somenteLeitura={ordemConcluida} comEstoque={dados.comEstoque} aoAlterar={(produtoId, proxima) => void aplicarQuantidade(produtoId, proxima)} aoAbrirFicha={setFichaProdutoId} />
      {dados.comEstoque && !ordemConcluida ? <HStack><Button label="Concluir o dia e dar baixa no estoque" variant="primary" size="lg" isDisabled={baixando || preparando} isLoading={preparando} onClick={() => void abrirConclusao()} /></HStack> : null}

      <DialogosDoModoFoco
        itemDaFicha={itemDaFicha}
        ficha={fichaProdutoId ? dados.fichasTecnicas[fichaProdutoId] : undefined}
        fichaAberta={Boolean(fichaProdutoId)}
        aoFecharFicha={() => setFichaProdutoId(null)}
        confirmandoBaixa={confirmandoBaixa}
        itens={itens}
        lotesPorProduto={lotesPorProduto}
        alterarLote={(produtoId, novo) => setLotesPorProduto((atuais) => ({ ...atuais, [produtoId]: { ...(atuais[produtoId] ?? {}), ...novo } }))}
        fecharConclusao={() => setConfirmandoBaixa(false)}
        confirmarConclusao={() => concluirDia(false)}
        baixando={baixando}
        divergencias={divergencias}
        fecharDivergencias={() => { if (!baixando) setDivergencias([]) }}
        registrarDivergencia={() => concluirDia(true)}
        corrigirSaldo={corrigirSaldo}
        erroDivergencia={erroDivergencia}
        lotesDoDia={lotesDoDia}
        etiquetasAbertas={etiquetasAbertas}
        fecharEtiquetas={() => setEtiquetasAbertas(false)}
      />
    </VStack>
  )
}
