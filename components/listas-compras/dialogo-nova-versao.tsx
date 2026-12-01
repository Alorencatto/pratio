"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { descreverPeriodo } from "@/lib/domain/lista-compras-texto"
import { ErroApi, postar } from "@/lib/http/cliente"

interface Props {
  periodo: { de: ISODateString; ate: ISODateString }
  incluirPendentes: boolean
  versao: number
}

/**
 * "Gerar nova lista" é sempre explícito (ADR 0015): recalcula pelos pedidos e preços de agora e cria
 * outra versão; a versão atual e as marcações de compra ficam preservadas.
 */
export function DialogoNovaVersao({ periodo, incluirPendentes, versao }: Props) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function gerar() {
    setEnviando(true)
    setErro(null)
    try {
      const resposta = await postar<{ lista: { id: string } }>("/api/v1/listas-compras", {
        ...periodo,
        incluirPendentes,
        novaVersao: true,
      })
      setAberto(false)
      router.push(`/listas-compras/${resposta.lista.id}`)
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível gerar a nova lista. Tente novamente.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Button
        label="Gerar nova lista"
        variant="secondary"
        size="lg"
        onClick={() => {
          setErro(null)
          setAberto(true)
        }}
      />
      <Dialog
        isOpen={aberto}
        onOpenChange={(proximo) => {
          if (!proximo && !enviando) setAberto(false)
        }}
        purpose="form"
      >
        <VStack gap={4}>
          <Heading level={2}>Gerar uma nova lista?</Heading>
          <Text>
            {`Vamos recalcular a lista de ${descreverPeriodo({ periodo })} com os pedidos e preços de agora. A versão ${versao} continua salva, com as suas marcações de compra.`}
          </Text>
          {erro ? <Banner status="error" title="Não foi possível gerar" description={erro} collapsible={false} /> : null}
          <HStack gap={3} hAlign="end">
            <Button label="Voltar" variant="secondary" size="lg" isDisabled={enviando} onClick={() => setAberto(false)} />
            <Button label="Gerar nova versão" variant="primary" size="lg" isLoading={enviando} onClick={gerar} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  )
}
