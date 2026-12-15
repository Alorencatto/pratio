"use client"

import { useState } from "react"
import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { DivergenciaDeInsumo } from "@/lib/domain/divergencia-estoque"
import { LIMITE_ETIQUETAS_POR_PDF } from "@/lib/domain/quantidade-etiquetas"
import type { LoteCriadoNaOrdem } from "@/lib/services/ordens-producao"

export type ItemParaLoteNoFoco = {
  produtoId: string
  nome: string
  quantidadeProduzida: number
  exigeValidade: boolean
}

/** Diálogo de conclusão com lote/validade, divergência de estoque (#196) e etiquetas (#195). */
export function DialogoConcluirProducao({
  aberto,
  itens,
  lotes,
  aoAlterarLote,
  carregando,
  erro,
  divergencias,
  aoFechar,
  aoConfirmar,
  aoRegistrarDivergencia,
}: {
  aberto: boolean
  itens: ItemParaLoteNoFoco[]
  lotes: Record<string, DadosDoLote>
  aoAlterarLote: (produtoId: string, dados: DadosDoLote) => void
  carregando: boolean
  erro: string | null
  divergencias: DivergenciaDeInsumo[]
  aoFechar: () => void
  aoConfirmar: () => void
  aoRegistrarDivergencia: () => void
}) {
  const bloqueadoPorValidade = itens.some(
    (item) => item.exigeValidade && item.quantidadeProduzida > 0 && !lotes[item.produtoId]?.validade,
  )
  const comDivergencia = divergencias.length > 0

  return (
    <Dialog
      isOpen={aberto}
      onOpenChange={(agora) => {
        if (!agora && !carregando) aoFechar()
      }}
      purpose="form"
    >
      <VStack gap={4}>
        <Heading level={2}>{comDivergencia ? "Estoque insuficiente" : "Concluir o dia e dar baixa?"}</Heading>
        {comDivergencia ? (
          <Text>
            Falta saldo em {divergencias.length === 1 ? "1 insumo" : `${divergencias.length} insumos`}. Você pode
            baixar só o disponível e registrar a diferença como “Saldo não registrado”, ou corrigir o estoque
            agora.
          </Text>
        ) : (
          <Text>
            A conclusão encerra a edição e desconta os insumos das quantidades produzidas. Confira validade e
            código dos lotes antes de confirmar.
          </Text>
        )}
        {comDivergencia ? (
          <VStack gap={2}>
            {divergencias.map((item) => (
              <Text key={item.insumoId}>
                {item.nome}: precisa{" "}
                {formatarQuantidade(Number(item.necessario), item.unidade)}, tem{" "}
                {formatarQuantidade(Number(item.disponivel), item.unidade)}, falta{" "}
                {formatarQuantidade(Number(item.falta), item.unidade)}
              </Text>
            ))}
          </VStack>
        ) : null}
        {!comDivergencia
          ? itens.map((item) => (
              <VStack key={item.produtoId} gap={2}>
                <Text weight="semibold">
                  {item.nome} · {item.quantidadeProduzida} produzida(s)
                </Text>
                <CamposDoLote
                  dados={lotes[item.produtoId] ?? {}}
                  item={item.nome}
                  ocupado={carregando}
                  aoAlterar={(dados) => aoAlterarLote(item.produtoId, dados)}
                />
              </VStack>
            ))
          : null}
        {erro && !comDivergencia ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {bloqueadoPorValidade && !comDivergencia ? (
          <Text color="secondary">Produtos que exigem validade precisam da data preenchida.</Text>
        ) : null}
        <HStack gap={2} wrap="wrap" hAlign="end">
          <Button label="Cancelar" variant="secondary" isDisabled={carregando} onClick={aoFechar} />
          {comDivergencia ? (
            <>
              <Button label="Corrigir no estoque" variant="secondary" href="/estoque" isDisabled={carregando} />
              <Button
                label="Baixar e registrar divergência"
                variant="primary"
                isLoading={carregando}
                onClick={aoRegistrarDivergencia}
              />
            </>
          ) : (
            <Button
              label="Confirmar baixa"
              variant="primary"
              isLoading={carregando}
              isDisabled={bloqueadoPorValidade}
              onClick={aoConfirmar}
            />
          )}
        </HStack>
      </VStack>
    </Dialog>
  )
}

/** Etiquetas do dia após a conclusão: uma linha por lote, quantidade = produzido (máx. 100). */
export function EtiquetasDoDia({
  lotes,
  aberta,
  aoFechar,
}: {
  lotes: LoteCriadoNaOrdem[]
  aberta: boolean
  aoFechar: () => void
}) {
  return (
    <Dialog
      isOpen={aberta}
      onOpenChange={(agora) => {
        if (!agora) aoFechar()
      }}
      purpose="form"
    >
      <VStack gap={4}>
        <Heading level={2}>Etiquetas do dia</Heading>
        <Text>Gere o PDF de cada lote criado na conclusão. A quantidade sugerida é a produzida (até 100 por PDF).</Text>
        {lotes.map((lote) => (
          <LinhaEtiquetaDoLote key={lote.id} lote={lote} />
        ))}
        <HStack hAlign="end">
          <Button label="Fechar" variant="secondary" onClick={aoFechar} />
        </HStack>
      </VStack>
    </Dialog>
  )
}

function LinhaEtiquetaDoLote({ lote }: { lote: LoteCriadoNaOrdem }) {
  const sugerida = Math.min(Math.max(1, Math.trunc(lote.quantidade) || 1), LIMITE_ETIQUETAS_POR_PDF)
  const [quantidade, setQuantidade] = useState(sugerida)
  const base = `/api/v1/produtos/${lote.produtoId}/etiqueta-pdf?loteId=${encodeURIComponent(lote.id)}&quantidade=${quantidade}`

  return (
    <VStack gap={2}>
      <Text weight="semibold">
        {lote.nome} · {lote.codigo}
        {lote.validade ? ` · val. ${lote.validade.split("-").reverse().join("/")}` : ""}
      </Text>
      <TextInput
        label={`Quantidade de etiquetas de ${lote.nome}`}
        inputMode="numeric"
        value={String(quantidade)}
        onChange={(valor) => {
          const n = Number(valor)
          if (!/^\d+$/.test(valor)) return
          setQuantidade(Math.min(Math.max(1, n), LIMITE_ETIQUETAS_POR_PDF))
        }}
      />
      <HStack gap={2} wrap="wrap">
        <Button label="Térmica" variant="primary" href={`${base}&formato=termica`} />
        <Button label="Com marca" variant="secondary" href={`${base}&formato=colorida`} />
        <Button label="P&B" variant="ghost" href={`${base}&formato=pb`} />
      </HStack>
    </VStack>
  )
}
