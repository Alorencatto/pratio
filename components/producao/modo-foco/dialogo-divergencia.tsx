"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import type { ISODateString } from "@/lib/domain/datas"
import type { DetalheDivergencia } from "@/lib/domain/divergencia-de-estoque"
import { formatarQuantidade } from "@/lib/domain/lista-compras-texto"

export interface EntradaRapidaDeSaldo {
  insumoId: string
  quantidade: string
  validade?: ISODateString
  codigoLote?: string
}

function quantidadeParaInput(valor: string): string {
  return valor.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")
}

function quantidadeValida(valor: string, unidade: DetalheDivergencia["unidade"]): boolean {
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(valor)) return false
  if (Number(valor) <= 0) return false
  return unidade !== "UN" || /^\d+$/.test(valor)
}

/** #196: conclusão com saldo insuficiente — registrar divergência ou corrigir o saldo com entrada rápida. */
export function DialogoDivergencia({
  aberta,
  divergencias,
  aoFechar,
  aoRegistrarDivergencia,
  aoCorrigirSaldo,
  carregando = false,
  erro,
}: {
  aberta: boolean
  divergencias: DetalheDivergencia[]
  aoFechar: () => void
  aoRegistrarDivergencia: () => void | Promise<void>
  aoCorrigirSaldo: (entradas: EntradaRapidaDeSaldo[]) => void | Promise<void>
  carregando?: boolean
  erro?: string | null
}) {
  const [quantidades, setQuantidades] = useState<Record<string, string>>(() =>
    Object.fromEntries(divergencias.map((item) => [item.insumoId, quantidadeParaInput(item.faltante)])),
  )
  const [lotes, setLotes] = useState<Record<string, DadosDoLote>>({})

  const entradasValidas = divergencias.every((item) => {
    const quantidade = quantidades[item.insumoId] ?? ""
    const dados = lotes[item.insumoId] ?? {}
    return quantidadeValida(quantidade, item.unidade) && (!item.exigeValidade || Boolean(dados.validade))
  })

  function alterarLote(insumoId: string, dados: DadosDoLote) {
    setLotes((atuais) => ({ ...atuais, [insumoId]: { ...(atuais[insumoId] ?? {}), ...dados } }))
  }

  function corrigirSaldo() {
    if (!entradasValidas) return
    void aoCorrigirSaldo(divergencias.map((item) => {
      const dados = lotes[item.insumoId] ?? {}
      return {
        insumoId: item.insumoId,
        quantidade: quantidades[item.insumoId] ?? "0",
        ...(dados.validade ? { validade: dados.validade } : {}),
        ...(dados.codigoLote ? { codigoLote: dados.codigoLote } : {}),
      }
    }))
  }

  return (
    <Dialog
      isOpen={aberta}
      onOpenChange={(abertoAgora) => {
        if (!abertoAgora && !carregando) aoFechar()
      }}
      width="min(90vw, 46rem)"
      purpose="form"
      padding={5}
    >
      <VStack gap={4}>
        <Heading level={2}>Estoque insuficiente para concluir</Heading>
        <Text color="secondary">
          Alguns insumos não têm saldo suficiente para a produção. Você pode dar baixa apenas do saldo
          existente e registrar a diferença como ajuste, ou lançar uma entrada rápida para corrigir o saldo
          agora.
        </Text>

        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}

        <VStack gap={4}>
          {divergencias.map((item) => {
            const dados = lotes[item.insumoId] ?? {}
            const erroValidade = item.exigeValidade && !dados.validade
              ? "Informe a validade da entrada."
              : undefined
            return (
              <VStack key={item.insumoId} gap={2}>
                <Text weight="semibold">{item.nome}</Text>
                <Text color="secondary">
                  Necessário: {formatarQuantidade(Number(item.necessario), item.unidade)} · saldo:{" "}
                  {formatarQuantidade(Number(item.saldo), item.unidade)} · falta:{" "}
                  {formatarQuantidade(Number(item.faltante), item.unidade)}
                </Text>
                <TextInput
                  label={`Quantidade de entrada de ${item.nome}`}
                  inputMode="decimal"
                  value={quantidades[item.insumoId] ?? ""}
                  isDisabled={carregando}
                  status={quantidadeValida(quantidades[item.insumoId] ?? "", item.unidade)
                    ? undefined
                    : { type: "error", message: "Informe uma quantidade maior que zero." }}
                  onChange={(valor) => setQuantidades((atuais) => ({ ...atuais, [item.insumoId]: valor }))}
                />
                <CamposDoLote
                  dados={dados}
                  item={item.nome}
                  ocupado={carregando}
                  exigirValidade={Boolean(item.exigeValidade)}
                  erroValidade={erroValidade}
                  aoAlterar={(novo) => alterarLote(item.insumoId, novo)}
                />
              </VStack>
            )
          })}
        </VStack>

        <VStack gap={2}>
          <Button
            label="Lançar entradas e concluir"
            variant="secondary"
            isLoading={carregando}
            isDisabled={!entradasValidas}
            onClick={corrigirSaldo}
          />
          <Button
            label="Dar baixa do saldo e registrar divergência"
            variant="primary"
            isDisabled={carregando}
            onClick={() => void aoRegistrarDivergencia()}
          />
          <Button label="Cancelar" variant="ghost" isDisabled={carregando} onClick={aoFechar} />
        </VStack>
      </VStack>
    </Dialog>
  )
}
