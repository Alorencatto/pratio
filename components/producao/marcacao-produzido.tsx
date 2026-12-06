"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { atualizar, ErroApi } from "@/lib/http/cliente"

type MarcacaoSalva = {
  quantidadeProduzida: number
  atualizadoEm: string
}

/**
 * Controle de marcação leve (RF-509): quantidade por produto/dia sem Estoque.
 * Otimista na UI; reverte e avisa se a gravação falhar.
 */
export function MarcacaoProduzido({
  data,
  produtoId,
  nome,
  quantidadePlanejada,
  quantidadeInicial,
  onAtualizado,
}: {
  data: ISODateString
  produtoId: string
  nome: string
  quantidadePlanejada: number
  quantidadeInicial: number
  onAtualizado: (quantidade: number) => void
}) {
  const [valor, setValor] = useState(String(quantidadeInicial))
  const [salvo, setSalvo] = useState(quantidadeInicial)
  const [ocupado, setOcupado] = useState(false)
  const [erroCampo, setErroCampo] = useState<string | null>(null)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [pedirConfirmacao, setPedirConfirmacao] = useState(false)

  async function gravar(confirmarAcimaDoPlanejado: boolean) {
    const parseado = Number(valor)
    if (!/^\d+$/.test(valor.trim())) {
      setErroCampo("Informe uma quantidade inteira.")
      setPedirConfirmacao(false)
      return
    }
    if (parseado > quantidadePlanejada && !confirmarAcimaDoPlanejado) {
      setErroCampo("Quantidade acima do planejado. Confirme para salvar.")
      setPedirConfirmacao(true)
      return
    }

    const anterior = salvo
    setOcupado(true)
    setErroCampo(null)
    setErroGeral(null)
    setPedirConfirmacao(false)
    onAtualizado(parseado)
    setSalvo(parseado)

    try {
      await atualizar<MarcacaoSalva>("/api/v1/producao/marcacoes", {
        data,
        produtoId,
        quantidade: parseado,
        quantidadePlanejada,
        confirmarAcimaDoPlanejado,
      })
    } catch (falha) {
      onAtualizado(anterior)
      setSalvo(anterior)
      setValor(String(anterior))
      if (falha instanceof ErroApi && falha.code === "QUANTIDADE_INVALIDA") {
        setErroCampo(falha.message)
      } else {
        setErroGeral("Não foi possível salvar. Tente de novo.")
      }
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={2} className="pratio-marcacao-produzido">
      <HStack gap={2} wrap="wrap" vAlign="end">
        <TextInput
          label={`Produzido de ${nome}`}
          inputMode="numeric"
          value={valor}
          isDisabled={ocupado}
          width="7rem"
          status={erroCampo ? { type: "error", message: erroCampo } : undefined}
          onChange={(proximo) => {
            setValor(proximo)
            setErroCampo(null)
            setErroGeral(null)
            setPedirConfirmacao(false)
          }}
        />
        <Button
          label="Salvar"
          variant="secondary"
          size="lg"
          isLoading={ocupado}
          isDisabled={ocupado}
          onClick={() => void gravar(false)}
        />
        <Button
          label="Tudo"
          variant="ghost"
          size="lg"
          isDisabled={ocupado}
          onClick={() => {
            setValor(String(quantidadePlanejada))
            setErroCampo(null)
            setPedirConfirmacao(false)
          }}
        />
      </HStack>
      {pedirConfirmacao ? (
        <Button
          label="Salvar mesmo assim"
          variant="primary"
          size="lg"
          isLoading={ocupado}
          onClick={() => void gravar(true)}
        />
      ) : null}
      {erroGeral ? <Banner status="error" title={erroGeral} collapsible={false} /> : null}
    </VStack>
  )
}
