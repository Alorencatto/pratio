"use client"

import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"

import type { ItemDoModoFoco } from "./tipos"

/** #195: confirma a conclusão do dia e coleta validade e código do lote dos produtos com Estoque. */
export function DialogoConcluirDia({
  aberta,
  itens,
  lotes,
  aoAlterarLote,
  aoFechar,
  aoConfirmar,
  carregando = false,
}: {
  aberta: boolean
  itens: ItemDoModoFoco[]
  lotes: Record<string, DadosDoLote>
  aoAlterarLote: (produtoId: string, dados: DadosDoLote) => void
  aoFechar: () => void
  aoConfirmar: () => void | Promise<void>
  carregando?: boolean
}) {
  const comLote = itens.filter((item) => item.estocavel && item.quantidadeProduzida > 0)
  const faltaValidade = comLote.some((item) => item.exigeValidade && !lotes[item.produtoId]?.validade)

  return (
    <Dialog
      isOpen={aberta}
      onOpenChange={(abertoAgora) => {
        if (!abertoAgora && !carregando) aoFechar()
      }}
      width="min(90vw, 40rem)"
      purpose="form"
      padding={5}
    >
      <VStack gap={4}>
        <Heading level={2}>Concluir o dia e dar baixa?</Heading>
        <Text color="secondary">
          A conclusão encerra a edição e desconta os insumos das quantidades produzidas. Confira validade
          e código do lote de cada produto com Estoque.
        </Text>

        {comLote.map((item) => {
          const dados = lotes[item.produtoId] ?? {}
          const erroValidade = item.exigeValidade && !dados.validade
            ? "Informe a validade para concluir."
            : undefined
          return (
            <VStack key={item.produtoId} gap={2}>
              <Text weight="semibold">{item.nome} · {item.quantidadeProduzida} un</Text>
              <CamposDoLote
                dados={dados}
                item={item.nome}
                ocupado={carregando}
                exigirValidade={Boolean(item.exigeValidade)}
                erroValidade={erroValidade}
                aoAlterar={(novo) => aoAlterarLote(item.produtoId, novo)}
              />
            </VStack>
          )
        })}

        <HStack gap={2} hAlign="end">
          <Button label="Cancelar" variant="secondary" isDisabled={carregando} onClick={aoFechar} />
          <Button
            label="Confirmar baixa"
            variant="primary"
            isLoading={carregando}
            isDisabled={faltaValidade}
            onClick={() => void aoConfirmar()}
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}
