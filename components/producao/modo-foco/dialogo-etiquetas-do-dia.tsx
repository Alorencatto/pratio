"use client"

import { useState } from "react"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"
import type { LoteDaOrdem } from "@/lib/services/ordens-producao"

type FormatoDaEtiqueta = "termica" | "colorida" | "pb"

const FORMATOS = [
  { value: "termica", label: "Térmica" },
  { value: "colorida", label: "Colorida" },
  { value: "pb", label: "P&B" },
]

function quantidadeSugerida(lote: LoteDaOrdem): string {
  const quantidade = Math.min(Math.max(lote.quantidade, 1), 100)
  return String(quantidade)
}

/** #195: depois de concluir, um item por lote criado com a quantidade produzida e o PDF do lote. */
export function DialogoEtiquetasDoDia({
  aberta,
  lotes,
  aoFechar,
}: {
  aberta: boolean
  lotes: LoteDaOrdem[]
  aoFechar: () => void
}) {
  const [formato, setFormato] = useState<FormatoDaEtiqueta>("termica")
  const [quantidades, setQuantidades] = useState<Record<string, string>>(() =>
    Object.fromEntries(lotes.map((lote) => [lote.id, quantidadeSugerida(lote)])),
  )

  function alterarQuantidade(loteId: string, valor: string) {
    setQuantidades((atuais) => ({ ...atuais, [loteId]: valor }))
  }

  function gerarPdf(lote: LoteDaOrdem) {
    const quantidade = quantidadeDeEtiquetas(quantidades[lote.id] ?? null)
    if (quantidade === null) return
    const q = new URLSearchParams({
      loteId: lote.id,
      formato,
      quantidade: String(quantidade),
    })
    window.open(`/api/v1/produtos/${lote.produtoId}/etiqueta-pdf?${q}`, "_blank", "noopener")
  }

  return (
    <Dialog
      isOpen={aberta}
      onOpenChange={(abertoAgora) => {
        if (!abertoAgora) aoFechar()
      }}
      width="min(90vw, 44rem)"
      purpose="form"
      padding={5}
    >
      <VStack gap={4}>
        <Heading level={2}>Etiquetas do dia</Heading>
        <Text color="secondary">
          Um PDF por lote criado, até 100 etiquetas por arquivo. A etiqueta repete a fabricação, a validade
          e o código do lote.
        </Text>

        <VStack gap={2}>
          <Text weight="semibold">Formato</Text>
          <HStack gap={2} wrap="wrap">
            {FORMATOS.map((opcao) => (
              <Button
                key={opcao.value}
                label={opcao.label}
                size="sm"
                variant={formato === opcao.value ? "primary" : "secondary"}
                onClick={() => setFormato(opcao.value as FormatoDaEtiqueta)}
              />
            ))}
          </HStack>
        </VStack>

        <List hasDividers>
          {lotes.map((lote) => {
            const valor = quantidades[lote.id] ?? ""
            const quantidade = quantidadeDeEtiquetas(valor || null)
            const validade = lote.validade?.split("-").reverse().join("/")
            return (
              <ListItem
                key={lote.id}
                label={
                  <VStack gap={2}>
                    <Text weight="semibold">{lote.nome} · lote {lote.codigo}</Text>
                    <Text color="secondary">
                      {[`Produzido: ${lote.quantidade} un`, validade ? `Validade ${validade}` : null].filter(Boolean).join(" · ")}
                    </Text>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <TextInput
                        label={`Quantidade de etiquetas de ${lote.nome}`}
                        inputMode="numeric"
                        value={valor}
                        isLabelHidden
                        status={quantidade === null ? { type: "error", message: MENSAGEM_QUANTIDADE_ETIQUETAS } : undefined}
                        onChange={(novo) => alterarQuantidade(lote.id, novo)}
                      />
                      <Button
                        label={`Gerar PDF de ${lote.nome}`}
                        variant="secondary"
                        size="sm"
                        isDisabled={quantidade === null}
                        onClick={() => gerarPdf(lote)}
                      />
                    </HStack>
                  </VStack>
                }
              />
            )
          })}
        </List>

        <HStack hAlign="end">
          <Button label="Fechar" variant="secondary" onClick={aoFechar} />
        </HStack>
      </VStack>
    </Dialog>
  )
}
