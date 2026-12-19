"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { useToast } from "@astryxdesign/core/Toast"
import { useState } from "react"

import type { AgrupamentoDaLista } from "@/lib/domain/lista-compras-texto"
import { ErroApi, consultar } from "@/lib/http/cliente"

type Acao = "copiar" | "whatsapp"

function consultaDoAgrupamento(agrupamento: AgrupamentoDaLista): string {
  return agrupamento === "categoria" ? "" : `?agrupar=${agrupamento}`
}

/**
 * Compartilhamento assistido (RF-508): o texto e o PDF vêm do servidor já sem custo para a Cozinha (D50).
 * Nada é enviado automaticamente; o usuário escolhe copiar, abrir o WhatsApp ou baixar o PDF.
 * O agrupamento da tela segue no texto e no PDF.
 */
export function AcoesDeCompartilhamento({ listaId, agrupamento }: { listaId: string; agrupamento: AgrupamentoDaLista }) {
  const avisar = useToast()
  const [ocupado, setOcupado] = useState<Acao | null>(null)
  const consulta = consultaDoAgrupamento(agrupamento)

  async function buscarTexto(): Promise<string> {
    const resposta = await consultar<{ titulo: string; texto: string }>(`/api/v1/listas-compras/${listaId}/texto${consulta}`)
    return resposta.texto
  }

  async function executar(acao: Acao) {
    setOcupado(acao)
    try {
      const texto = await buscarTexto()
      if (acao === "copiar") {
        await navigator.clipboard.writeText(texto)
        avisar({ body: "Lista copiada.", type: "info", uniqueID: `lista-${listaId}-copiada` })
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer")
      }
    } catch (e) {
      avisar({
        body: e instanceof ErroApi ? e.message : "Não foi possível preparar a lista para compartilhar.",
        type: "error",
        uniqueID: `lista-${listaId}-compartilhar-erro`,
      })
    } finally {
      setOcupado(null)
    }
  }

  return (
    <HStack gap={2} wrap="wrap">
      <Button label="Copiar lista" variant="secondary" size="lg" isLoading={ocupado === "copiar"} onClick={() => executar("copiar")} />
      <Button
        label="Enviar no WhatsApp"
        variant="secondary"
        size="lg"
        isLoading={ocupado === "whatsapp"}
        onClick={() => executar("whatsapp")}
      />
      <Button label="Baixar PDF" variant="secondary" size="lg" href={`/api/v1/listas-compras/${listaId}/pdf${consulta}`} target="_blank" />
    </HStack>
  )
}
