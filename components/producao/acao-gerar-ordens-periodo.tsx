"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"

import type { ISODateString } from "@/lib/domain/datas"
import { ErroApi, postar } from "@/lib/http/cliente"

type ResumoDoLote = {
  criadas: number
  jaExistiam: number
  semProducao: number
  falhas: { data: ISODateString; mensagem: string }[]
  texto: string
}

/**
 * RF-510: gera as ordens diárias do período (até 7 dias) de uma vez.
 * Só aparece com Estoque; falha parcial permanece no resumo sem desfazer as criadas.
 */
export function AcaoGerarOrdensPeriodo({
  periodo,
  desabilitado,
}: {
  periodo: { de: ISODateString; ate: ISODateString; incluirPendentes: boolean }
  desabilitado: boolean
}) {
  const router = useRouter()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [resumo, setResumo] = useState<ResumoDoLote | null>(null)

  async function gerar() {
    setEnviando(true)
    setErro(null)
    setResumo(null)
    try {
      const resposta = await postar<ResumoDoLote>("/api/v1/producao/ordens/lote", periodo)
      setResumo(resposta)
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível gerar as ordens. Tente de novo.")
    } finally {
      setEnviando(false)
    }
  }

  const comFalha = Boolean(resumo && resumo.falhas.length > 0)

  return (
    <VStack gap={2} className="pratio-acao-gerar-ordens">
      <Button
        label="Gerar ordens da semana"
        variant="secondary"
        size="lg"
        isLoading={enviando}
        isDisabled={desabilitado || enviando}
        onClick={() => void gerar()}
      />
      {erro ? (
        <Banner status="error" title="Não foi possível gerar as ordens" description={erro} collapsible={false} />
      ) : null}
      {resumo ? (
        <Banner
          status={comFalha ? "warning" : "success"}
          title={comFalha ? "Ordens geradas com avisos" : "Ordens geradas"}
          description={resumo.texto}
          collapsible={false}
        />
      ) : null}
    </VStack>
  )
}
