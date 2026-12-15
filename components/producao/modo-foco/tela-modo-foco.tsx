/* eslint-disable max-lines -- modo foco concentra perda, rendimento e conclusão (#200/#204/#195) */
"use client"

import { useEffect, useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"

import type { DadosDoLote } from "@/components/estoque/campos-do-lote"
import type { DivergenciaDeInsumo } from "@/lib/domain/divergencia-estoque"
import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { sugestaoDeLoteDaProducao } from "@/lib/domain/lotes-estoque"
import { ErroApi, atualizar, aplicarParcial, postar } from "@/lib/http/cliente"
import type { LoteCriadoNaOrdem, OrdemDeProducaoData } from "@/lib/services/ordens-producao"

import { DialogoRegistrarPerda } from "@/components/estoque/dialogo-registrar-perda"

import { PreparoPorReceita } from "../preparo-por-receita"
import { CamposRendimentoReal } from "./campos-rendimento-real"
import { CartaoFocoProduto } from "./cartao-foco-produto"
import {
  DialogoConcluirProducao,
  EtiquetasDoDia,
} from "./dialogo-concluir-e-etiquetas"
import { FichaNoFoco } from "./ficha-no-foco"
import type { DadosDoModoFoco, ItemDoModoFoco } from "./tipos"

type MarcacaoSalva = { quantidadeProduzida: number }

function fundirComOrdem(itens: ItemDoModoFoco[], ordem: OrdemDeProducaoData): ItemDoModoFoco[] {
  return itens.map((item) => {
    const daOrdem = ordem.itens.find((o) => o.produtoId === item.produtoId)
    if (!daOrdem) return item
    return {
      ...item,
      itemOrdemId: daOrdem.id,
      estocavel: daOrdem.estocavel,
      validadeDias: daOrdem.validadeDias,
      exigeValidade: daOrdem.exigeValidade,
      quantidadeProduzida: daOrdem.qtdeProduzida,
    }
  })
}

function lotesSugeridos(data: DadosDoModoFoco["data"], itens: ItemDoModoFoco[]): Record<string, DadosDoLote> {
  let sequencia = 0
  const sugeridos: Record<string, DadosDoLote> = {}
  for (const item of itens) {
    if (!item.estocavel) continue
    sequencia += 1
    sugeridos[item.produtoId] = sugestaoDeLoteDaProducao({
      data,
      sequencia,
      validadeDias: item.validadeDias ?? null,
    })
  }
  return sugeridos
}

/**
 * Modo foco de um dia: cartões grandes, −/+, ficha e conclusão com baixa (#150 / #195).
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
  const [baixando, setBaixando] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [erroConclusao, setErroConclusao] = useState<string | null>(null)
  const [divergencias, setDivergencias] = useState<DivergenciaDeInsumo[]>([])
  const [lotes, setLotes] = useState<Record<string, DadosDoLote>>(() => lotesSugeridos(dados.data, dados.itens))
  const [etiquetas, setEtiquetas] = useState<LoteCriadoNaOrdem[]>([])
  const [mostrandoEtiquetas, setMostrandoEtiquetas] = useState(false)
  const [perdaProdutoId, setPerdaProdutoId] = useState<string | null>(null)

  useEffect(() => {
    function aoTecla(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return
      evento.preventDefault()
      router.push(dados.voltarHref)
    }
    window.addEventListener("keydown", aoTecla)
    return () => window.removeEventListener("keydown", aoTecla)
  }, [dados.voltarHref, router])

  const diaLivre = itens.length === 0
  const itemDaFicha = itens.find((item) => item.produtoId === fichaProdutoId)
  const itensParaLote = itens.filter((item) => item.estocavel && item.quantidadeProduzida > 0)

  async function obterOrdemAtual(quantidades: Map<string, number>): Promise<{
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
      atuais = fundirComOrdem(atuais, ordem).map((item) => ({
        ...item,
        quantidadeProduzida: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
      }))
      setOrdemId(id)
      setItens(atuais)
      setLotes(lotesSugeridos(dados.data, atuais))
    }
    return { id, itens: atuais }
  }

  async function salvarComEstoque(
    quantidades: Map<string, number>,
    concluir: boolean,
    lotesDaConclusao?: Record<string, DadosDoLote>,
    registrarDivergencia = false,
  ) {
    const ordem = await obterOrdemAtual(quantidades)
    const atualizada = await aplicarParcial<OrdemDeProducaoData>(
      `/api/v1/producao/ordens/${ordem.id}/itens`,
      {
        concluir,
        registrarDivergencia,
        itens: ordem.itens
          .filter((item) => item.itemOrdemId)
          .map((item) => ({
            id: item.itemOrdemId!,
            quantidade: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
            ...(concluir
              && item.estocavel
              && (quantidades.get(item.produtoId) ?? item.quantidadeProduzida) > 0
              ? lotesDaConclusao?.[item.produtoId] ?? {}
              : {}),
          })),
      },
    )
    setItens((anteriores) => fundirComOrdem(anteriores, atualizada).map((item) => ({
      ...item,
      quantidadeProduzida: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
    })))
    if (atualizada.status === "CONCLUIDA") {
      setOrdemConcluida(true)
      return atualizada.lotesCriados
    }
    return []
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
        [produtoId]: falha instanceof ErroApi ? falha.message : "Não foi possível salvar. Tente de novo.",
      }))
    } finally {
      setOcupados((o) => ({ ...o, [produtoId]: false }))
    }
  }

  async function abrirConclusao() {
    setErroConclusao(null)
    setErroGeral(null)
    setDivergencias([])
    setBaixando(true)
    try {
      const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      const { itens: atuais } = await obterOrdemAtual(mapa)
      setLotes((anteriores) => {
        const sugeridos = lotesSugeridos(dados.data, atuais)
        const mesclados: Record<string, DadosDoLote> = {}
        for (const [id, sugestao] of Object.entries(sugeridos)) {
          mesclados[id] = { ...sugestao, ...anteriores[id] }
        }
        return mesclados
      })
      setConfirmandoBaixa(true)
    } catch (falha) {
      setErroGeral(falha instanceof ErroApi ? falha.message : "Não foi possível preparar a conclusão.")
    } finally {
      setBaixando(false)
    }
  }

  function ehDivergencia(falha: unknown): falha is ErroApi & { details: DivergenciaDeInsumo[] } {
    return (
      falha instanceof ErroApi
      && falha.code === "SALDO_INSUFICIENTE"
      && Array.isArray(falha.details)
      && falha.details.length > 0
      && typeof (falha.details[0] as { insumoId?: string }).insumoId === "string"
    )
  }

  async function concluirDia(registrarDivergencia = false) {
    setBaixando(true)
    setErroGeral(null)
    setErroConclusao(null)
    if (!registrarDivergencia) setDivergencias([])
    try {
      const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      const criados = await salvarComEstoque(mapa, true, lotes, registrarDivergencia)
      setConfirmandoBaixa(false)
      setDivergencias([])
      if (dados.comNutricao && criados.length > 0) {
        setEtiquetas(criados)
        setMostrandoEtiquetas(true)
      } else {
        router.refresh()
      }
    } catch (falha) {
      if (ehDivergencia(falha)) {
        setDivergencias(falha.details)
        setErroConclusao(null)
      } else {
        const mensagem = falha instanceof ErroApi ? falha.message : "Não foi possível concluir o dia. Tente de novo."
        setErroConclusao(mensagem)
        setErroGeral(mensagem)
      }
    } finally {
      setBaixando(false)
    }
  }

  if (diaLivre) {
    return (
      <VStack gap={5} padding={5} className="pratio-modo-foco">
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
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>
            <Heading level={1}>Modo foco · {dataBrasileira(dados.data)}</Heading>
            <Text color="secondary">
              {dados.comEstoque
                ? "Marque o produzido; a baixa de insumos só acontece ao concluir o dia."
                : "Marque o produzido. Sem Estoque, não há baixa de insumos."}
            </Text>
          </VStack>
        </StackItem>
        <Button label="Sair" variant="secondary" size="lg" href={dados.voltarHref} />
      </HStack>

      {erroGeral && !confirmandoBaixa ? <Banner status="error" title={erroGeral} collapsible={false} /> : null}
      {ordemConcluida ? (
        <Banner
          status="success"
          title="Dia concluído"
          description="A ordem deste dia já foi baixada no estoque."
          collapsible={false}
        />
      ) : null}

      {dados.preparosPorReceita.length > 0 ? (
        <VStack gap={3}>
          <Heading level={2}>Por receita</Heading>
          <PreparoPorReceita preparos={dados.preparosPorReceita} />
          {dados.preparosPorReceita.map((preparo) => (
            <CamposRendimentoReal
              key={`rend-${preparo.receitaId}`}
              receitaId={preparo.receitaId}
              nome={preparo.nome}
              esperado={preparo.rendimentoFicha}
              unidade={preparo.rendimentoUnidade}
              data={dados.data}
              ordemProducaoId={ordemId}
            />
          ))}
        </VStack>
      ) : null}

      <VStack gap={4}>
        {itens.map((item) => (
          <CartaoFocoProduto
            key={item.produtoId}
            nome={item.nome}
            quantidadePlanejada={item.quantidadePlanejada}
            quantidadeProduzida={item.quantidadeProduzida}
            ocupado={Boolean(ocupados[item.produtoId])}
            somenteLeitura={ordemConcluida}
            erro={erros[item.produtoId] ?? null}
            onAlterar={(proxima) => void aplicarQuantidade(item.produtoId, proxima)}
            onFicha={() => setFichaProdutoId(item.produtoId)}
            onPerda={
              dados.comEstoque && item.estocavel
                ? () => setPerdaProdutoId(item.produtoId)
                : undefined
            }
            onTentarDeNovo={() => {
              void aplicarQuantidade(item.produtoId, tentativas[item.produtoId] ?? item.quantidadeProduzida)
            }}
          />
        ))}
      </VStack>

      {dados.comEstoque && !ordemConcluida ? (
        <HStack>
          <Button
            label="Concluir o dia e dar baixa no estoque"
            variant="primary"
            size="lg"
            isDisabled={baixando}
            onClick={() => void abrirConclusao()}
          />
        </HStack>
      ) : null}

      <FichaNoFoco
        nome={itemDaFicha?.nome ?? ""}
        ficha={fichaProdutoId ? dados.fichasTecnicas[fichaProdutoId] : undefined}
        quantidadePlanejada={itemDaFicha?.quantidadePlanejada ?? 0}
        aberta={Boolean(fichaProdutoId)}
        aoFechar={() => setFichaProdutoId(null)}
      />

      <DialogoConcluirProducao
        aberto={confirmandoBaixa}
        itens={itensParaLote.map((item) => ({
          produtoId: item.produtoId,
          nome: item.nome,
          quantidadeProduzida: item.quantidadeProduzida,
          exigeValidade: Boolean(item.exigeValidade),
        }))}
        lotes={lotes}
        aoAlterarLote={(produtoId, dadosLote) =>
          setLotes((atuais) => ({ ...atuais, [produtoId]: { ...atuais[produtoId], ...dadosLote } }))
        }
        carregando={baixando}
        erro={erroConclusao}
        divergencias={divergencias}
        aoFechar={() => {
          setConfirmandoBaixa(false)
          setDivergencias([])
        }}
        aoConfirmar={() => void concluirDia(false)}
        aoRegistrarDivergencia={() => void concluirDia(true)}
      />

      <EtiquetasDoDia
        lotes={etiquetas}
        aberta={mostrandoEtiquetas && etiquetas.length > 0}
        aoFechar={() => {
          setMostrandoEtiquetas(false)
          router.refresh()
        }}
      />

      {perdaProdutoId ? (
        <DialogoRegistrarPerda
          aberto
          alvos={itens
            .filter((i) => i.produtoId === perdaProdutoId)
            .map((i) => ({ tipo: "PRODUTO" as const, id: i.produtoId, nome: i.nome, unidade: "UN" }))}
          aoFechar={() => setPerdaProdutoId(null)}
        />
      ) : null}
    </VStack>
  )
}
