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

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { ErroApi, atualizar, aplicarParcial, postar } from "@/lib/http/cliente"
import type { OrdemDeProducaoData } from "@/lib/services/ordens-producao"

import { CartaoFocoProduto } from "./cartao-foco-produto"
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
      quantidadeProduzida: daOrdem.qtdeProduzida,
    }
  })
}

/**
 * Modo foco de um dia: cartões grandes, −/+, ficha e conclusão com baixa (#150).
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

  async function obterOrdemAtual(quantidades: Map<string, number>): Promise<{
    id: string
    itens: { id: string; quantidade: number }[]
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
    }
    return {
      id,
      itens: atuais
        .filter((item) => item.itemOrdemId)
        .map((item) => ({
          id: item.itemOrdemId!,
          quantidade: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
        })),
    }
  }

  async function salvarComEstoque(quantidades: Map<string, number>, concluir: boolean) {
    const ordem = await obterOrdemAtual(quantidades)
    const atualizada = await aplicarParcial<OrdemDeProducaoData>(
      `/api/v1/producao/ordens/${ordem.id}/itens`,
      { concluir, itens: ordem.itens },
    )
    setItens((anteriores) => fundirComOrdem(anteriores, atualizada).map((item) => ({
      ...item,
      quantidadeProduzida: quantidades.get(item.produtoId) ?? item.quantidadeProduzida,
    })))
    if (atualizada.status === "CONCLUIDA") setOrdemConcluida(true)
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

  async function concluirDia() {
    setBaixando(true)
    setErroGeral(null)
    try {
      const mapa = new Map(itens.map((item) => [item.produtoId, item.quantidadeProduzida]))
      await salvarComEstoque(mapa, true)
      setConfirmandoBaixa(false)
      router.refresh()
    } catch (falha) {
      setErroGeral(falha instanceof ErroApi ? falha.message : "Não foi possível concluir o dia. Tente de novo.")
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

      {erroGeral ? <Banner status="error" title={erroGeral} collapsible={false} /> : null}
      {ordemConcluida ? (
        <Banner
          status="success"
          title="Dia concluído"
          description="A ordem deste dia já foi baixada no estoque."
          collapsible={false}
        />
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
            onClick={() => setConfirmandoBaixa(true)}
          />
        </HStack>
      ) : null}

      <FichaNoFoco
        nome={itemDaFicha?.nome ?? ""}
        ficha={fichaProdutoId ? dados.fichasTecnicas[fichaProdutoId] : undefined}
        aberta={Boolean(fichaProdutoId)}
        aoFechar={() => setFichaProdutoId(null)}
      />

      <ConfirmacaoDestrutiva
        aberta={confirmandoBaixa}
        aoFechar={() => setConfirmandoBaixa(false)}
        titulo="Concluir o dia e dar baixa?"
        descricao="A conclusão encerra a edição e desconta os insumos das quantidades produzidas."
        rotuloAcao="Confirmar baixa"
        varianteAcao="primary"
        carregando={baixando}
        aoConfirmar={concluirDia}
      />
    </VStack>
  )
}
