"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { formatarNumero } from "@/lib/domain/formatacao"
import { ErroApi, postar } from "@/lib/http/cliente"

const UNIDADE: Record<string, string> = { G: "g", ML: "ml", UN: "un" }

export type ResumoRendimentoUI = {
  quantidadeRegistros: number
  janela: number
  mediaObservada: number | null
  rendimentoFicha: number
  desvioPercent: number | null
  alerta: boolean
  rendimentoUnidade: string
  limiarPercent: number
}

/** Aviso da média real. A ficha só muda depois da confirmação (#204). */
export function AvisoRendimentoReal({
  receitaId,
  resumo,
}: {
  receitaId: string
  resumo: ResumoRendimentoUI
}) {
  const [confirmando, setConfirmando] = useState(false)
  const [aplicando, setAplicando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  if (resumo.mediaObservada === null) return null
  if (Math.abs(resumo.mediaObservada - resumo.rendimentoFicha) < 0.001) return null

  const unidade = UNIDADE[resumo.rendimentoUnidade] ?? resumo.rendimentoUnidade
  const media = formatarNumero(resumo.mediaObservada, { max: 1 })
  const ficha = formatarNumero(resumo.rendimentoFicha, { max: 1 })
  const lotes = resumo.quantidadeRegistros === 1 ? "último lote" : `últimos ${resumo.quantidadeRegistros} lotes`
  const texto = `Rende em média ${media} ${unidade} em vez de ${ficha} ${unidade} nos ${lotes}.`

  async function aplicar() {
    setAplicando(true)
    setErro(null)
    try {
      await postar(`/api/v1/receitas/${receitaId}/rendimento`, { confirmar: true })
      setConfirmando(false)
      window.location.reload()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível atualizar a ficha.")
    } finally {
      setAplicando(false)
    }
  }

  return (
    <>
      <Banner
        status={resumo.alerta ? "warning" : "info"}
        title={resumo.alerta ? "Rendimento fora do esperado" : "Rendimento real da cozinha"}
        description={texto}
        collapsible={false}
        endContent={(
          <Button label="Atualizar ficha" variant="secondary" size="sm" onClick={() => setConfirmando(true)} />
        )}
      />
      <Dialog
        isOpen={confirmando}
        onOpenChange={(aberto) => {
          if (!aberto && !aplicando) setConfirmando(false)
        }}
        width="min(90vw, 32rem)"
        purpose="form"
        padding={5}
      >
        <VStack gap={4}>
          <Heading level={2}>Atualizar o rendimento da ficha?</Heading>
          <Text color="secondary">
            A ficha passa a render {media} {unidade}. O custo e a margem são recalculados, e a versão atual fica guardada.
          </Text>
          {erro ? <Text color="secondary">{erro}</Text> : null}
          <HStack gap={2} hAlign="end">
            <Button label="Cancelar" variant="secondary" isDisabled={aplicando} onClick={() => setConfirmando(false)} />
            <Button label="Atualizar ficha" variant="primary" isLoading={aplicando} onClick={() => void aplicar()} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  )
}
