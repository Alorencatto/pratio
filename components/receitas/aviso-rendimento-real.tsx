"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { ErroApi, consultar, postar } from "@/lib/http/cliente"

type Resumo = {
  rendimentoFicha: number
  unidade: string
  resumo: {
    mediaReal: number
    esperadoFicha: number
    desvioPercentual: number
    amostras: number
    alertaDesvio: boolean
  } | null
}

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** Aviso na ficha quando a cozinha rendeu diferente (#204). Atualizar só com confirmação. */
export function AvisoRendimentoReal({
  receitaId,
  podeAtualizar,
}: {
  receitaId: string
  podeAtualizar: boolean
}) {
  const router = useRouter()
  const [dados, setDados] = useState<Resumo | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aplicando, setAplicando] = useState(false)

  useEffect(() => {
    let ativo = true
    void consultar<Resumo>(`/api/v1/receitas/${receitaId}/rendimento-real`)
      .then((r) => {
        if (ativo) setDados(r)
      })
      .catch(() => {
        if (ativo) setDados(null)
      })
    return () => {
      ativo = false
    }
  }, [receitaId])

  if (!dados?.resumo?.alertaDesvio) return null
  const { resumo, unidade } = dados

  async function aplicar() {
    setAplicando(true)
    setErro(null)
    try {
      await postar(`/api/v1/receitas/${receitaId}/rendimento-real`, {})
      router.refresh()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível atualizar a ficha.")
      setAplicando(false)
    }
  }

  return (
    <VStack gap={2}>
      <Banner
        status="warning"
        title="Rendimento real diferente da ficha"
        description={`Rende em média ${NUMERO.format(resumo.mediaReal)} ${unidade.toLowerCase()} em vez de ${NUMERO.format(resumo.esperadoFicha)} nos últimos ${resumo.amostras} lotes (desvio ${NUMERO.format(resumo.desvioPercentual)}%).`}
        collapsible={false}
        endContent={
          podeAtualizar ? (
            <Button
              label="Atualizar ficha"
              variant="primary"
              size="sm"
              isLoading={aplicando}
              onClick={() => void aplicar()}
            />
          ) : undefined
        }
      />
      {erro ? <Text color="secondary">{erro}</Text> : null}
    </VStack>
  )
}
