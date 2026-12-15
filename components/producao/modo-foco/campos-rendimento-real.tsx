"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { ErroApi, postar } from "@/lib/http/cliente"

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Captura “Rendeu quanto?” no modo foco (#204). Sem custo. */
export function CamposRendimentoReal({
  receitaId,
  nome,
  esperado,
  unidade,
  data,
  ordemProducaoId,
}: {
  receitaId: string
  nome: string
  esperado: number
  unidade: string
  data: ISODateString
  ordemProducaoId: string | null
}) {
  const [real, setReal] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar() {
    setEnviando(true)
    setErro(null)
    setAviso(null)
    try {
      await postar("/api/v1/receitas/rendimentos", {
        receitaId,
        data,
        qtdeEsperada: esperado,
        qtdeReal: Number(real.replace(",", ".")),
        ...(ordemProducaoId ? { ordemProducaoId } : {}),
      })
      setAviso("Rendimento registrado.")
      setReal("")
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar o rendimento.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <VStack gap={2}>
      <Text weight="semibold">
        {nome} · esperado {NUMERO.format(esperado)} {unidade.toLowerCase()}
      </Text>
      <HStack gap={2} wrap="wrap" vAlign="end">
        <TextInput
          label="Rendeu quanto?"
          value={real}
          onChange={setReal}
          inputMode="decimal"
        />
        <Button
          label="Salvar rendimento"
          variant="secondary"
          size="md"
          isLoading={enviando}
          isDisabled={!real.trim() || enviando}
          onClick={() => void salvar()}
        />
      </HStack>
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
    </VStack>
  )
}
