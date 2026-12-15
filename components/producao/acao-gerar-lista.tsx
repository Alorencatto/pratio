"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { ErroApi, postar } from "@/lib/http/cliente"

interface Resposta {
  criada: boolean
  lista: { id: string }
}

/**
 * Gera (ou reabre) a lista de compras do período (RF-504). Se já existe lista para o mesmo período e
 * critério de pendentes, ela é reaberta: uma nova versão só nasce na própria lista, por ação explícita.
 */
export function AcaoGerarLista({
  periodo,
  desabilitado,
  variant = "primary",
  rotulo = "Gerar lista de compras",
}: {
  periodo: { de: ISODateString; ate: ISODateString; incluirPendentes: boolean }
  desabilitado: boolean
  variant?: "primary" | "secondary"
  rotulo?: string
}) {
  const router = useRouter()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function gerar() {
    setEnviando(true)
    setErro(null)
    try {
      const resposta = await postar<Resposta>("/api/v1/listas-compras", { ...periodo, novaVersao: false })
      router.push(`/listas-compras/${resposta.lista.id}`)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível gerar a lista de compras. Tente novamente.")
      setEnviando(false)
    }
  }

  return (
    <VStack gap={2}>
      <Button
        label={rotulo}
        variant={variant}
        size="lg"
        isLoading={enviando}
        isDisabled={desabilitado || enviando}
        onClick={gerar}
      />
      {erro ? <Banner status="error" title="Não foi possível gerar a lista" description={erro} collapsible={false} /> : null}
    </VStack>
  )
}
