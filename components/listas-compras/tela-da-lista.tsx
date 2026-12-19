"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Selector } from "@astryxdesign/core/Selector"
import { StackItem } from "@astryxdesign/core/Stack"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { descreverPendentes, descreverPeriodo, type AgrupamentoDaLista } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, atualizar } from "@/lib/http/cliente"

import { AcoesDeCompartilhamento } from "./acoes-de-compartilhamento"
import { DialogoNovaVersao } from "./dialogo-nova-versao"
import { ItensDaLista } from "./itens-da-lista"
import { ReceberItensDaLista } from "./receber-itens-da-lista"
import type { DadosDaListaDeCompras, StatusDaLista } from "./tipos"

const ROTULO_DO_STATUS: Record<StatusDaLista, { rotulo: string; cor: "neutral" | "accent" | "success" }> = {
  RASCUNHO: { rotulo: "Nada comprado ainda", cor: "neutral" },
  EM_ANDAMENTO: { rotulo: "Compras em andamento", cor: "accent" },
  CONCLUIDA: { rotulo: "Tudo comprado", cor: "success" },
}

function formatarGeracao(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: fuso }).format(new Date(iso))
}

function statusDoProgresso(comprados: number, total: number): StatusDaLista {
  if (total === 0) return "CONCLUIDA"
  if (comprados === 0) return "RASCUNHO"
  return comprados === total ? "CONCLUIDA" : "EM_ANDAMENTO"
}

/**
 * Lista de compras (RF-504/508): snapshot do momento da geração, marcação otimista de "comprado" e
 * compartilhamento. Se a API recusar a marcação, o item volta ao valor anterior e o motivo aparece.
 */
export function TelaDaLista({ lista, fuso, hojeRecebimento }: { lista: DadosDaListaDeCompras; fuso: string; hojeRecebimento?: ISODateString }) {
  const router = useRouter()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [marcados, setMarcados] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(lista.itens.map((item) => [item.id, item.comprado])),
  )
  const [emEnvio, setEmEnvio] = useState<ReadonlySet<string>>(new Set())
  const [erro, setErro] = useState<string | null>(null)
  const [agrupamento, setAgrupamento] = useState<AgrupamentoDaLista>("categoria")

  const itens = lista.itens.map((item) => ({ ...item, comprado: marcados[item.id] ?? item.comprado }))
  const aComprar = itens.filter((item) => item.embalagens > 0)
  const comprados = aComprar.filter((item) => item.comprado).length
  const situacao = ROTULO_DO_STATUS[statusDoProgresso(comprados, aComprar.length)]

  function alterarEnvio(id: string, enviando: boolean) {
    setEmEnvio((atual) => {
      const proximo = new Set(atual)
      if (enviando) proximo.add(id)
      else proximo.delete(id)
      return proximo
    })
  }

  async function marcar(id: string, comprado: boolean) {
    const anterior = marcados[id] ?? false
    setMarcados((atual) => ({ ...atual, [id]: comprado }))
    alterarEnvio(id, true)
    setErro(null)
    try {
      await atualizar(`/api/v1/listas-compras/${lista.id}`, { itens: [{ id, comprado }] })
    } catch (e) {
      setMarcados((atual) => ({ ...atual, [id]: anterior }))
      setErro(
        e instanceof ErroApi
          ? `Não foi possível salvar a marcação: ${e.message}`
          : "Não foi possível salvar a marcação. O item voltou ao estado anterior.",
      )
    } finally {
      alterarEnvio(id, false)
    }
  }

  const pedidos = lista.pedidos.quantidade
  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>
            <Heading level={1}>{lista.titulo}</Heading>
            <Text color="secondary">
              {`Versão ${lista.versao} · gerada em ${formatarGeracao(lista.geradaEm, fuso)} · ${descreverPeriodo(lista)}`}
            </Text>
            <Text color="secondary">
              {`${descreverPendentes(lista)} · baseada em ${pedidos} ${pedidos === 1 ? "pedido" : "pedidos"}`}
              {lista.custoEstimadoCentavos === undefined ? "" : ` · custo estimado ${formatarReais(lista.custoEstimadoCentavos)}`}
            </Text>
          </VStack>
        </StackItem>
        <DialogoNovaVersao periodo={lista.periodo} incluirPendentes={lista.incluirPendentes} versao={lista.versao} />
      </HStack>

      <HStack gap={2} vAlign="center">
        <StatusDot variant={situacao.cor} label={situacao.rotulo} />
        <Text weight="semibold">{aComprar.length ? `${comprados} de ${aComprar.length} comprados` : "Estoque suficiente para esta lista"}</Text>
        <Text color="secondary">{situacao.rotulo}</Text>
      </HStack>

      {lista.versoes.length > 1 ? (
        <Selector
          label="Versão da lista"
          value={lista.id}
          onChange={(id) => id !== lista.id && router.push(`/listas-compras/${id}`)}
          options={lista.versoes.map((v) => ({ value: v.id, label: `Versão ${v.versao} · ${formatarGeracao(v.geradaEm, fuso)}` }))}
        />
      ) : null}

      {erro ? <Banner status="error" title="Marcação não salva" description={erro} collapsible={false} /> : null}

      <AcoesDeCompartilhamento listaId={lista.id} agrupamento={agrupamento} />
      {hojeRecebimento && aComprar.length > 0
        ? <ReceberItensDaLista listaId={lista.id} itens={aComprar} hoje={hojeRecebimento} />
        : null}

      {itens.length === 0 ? (
        <EmptyState isCompact title="Lista sem itens" description="Esta versão não tem insumos para comprar." />
      ) : (
        <VStack gap={4}>
          <SegmentedControl
            label="Agrupar lista"
            value={agrupamento}
            onChange={(valor) => setAgrupamento(valor as AgrupamentoDaLista)}
            size="sm"
          >
            <SegmentedControlItem value="categoria" label="Categoria" />
            <SegmentedControlItem value="fornecedor" label="Fornecedor" />
          </SegmentedControl>
          <ItensDaLista itens={itens} celular={celular} agrupamento={agrupamento} emEnvio={emEnvio} onMarcar={marcar} />
        </VStack>
      )}

      <Text color="secondary">{lista.observacao}</Text>
      <Button label="Voltar para a produção" href={`/producao?de=${lista.periodo.de}&ate=${lista.periodo.ate}&incluirPendentes=${lista.incluirPendentes}`} variant="ghost" size="md" />
    </VStack>
  )
}
