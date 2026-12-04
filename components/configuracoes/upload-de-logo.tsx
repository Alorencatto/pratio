"use client"

import { Avatar } from "@astryxdesign/core/Avatar"
import { Button } from "@astryxdesign/core/Button"
import { FileInput } from "@astryxdesign/core/FileInput"
import { Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ErroApi } from "@/lib/http/cliente"

interface UploadDeLogoProps {
  nomeDoNegocio: string
  logoUrl: string | null
  podeEditar: boolean
}

/** Upload imediato do logo, isolado do formulário textual para evitar reenviar arquivo ao salvar configurações. */
export function UploadDeLogo({ nomeDoNegocio, logoUrl, podeEditar }: UploadDeLogoProps) {
  const router = useRouter()
  const showToast = useToast()
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")

  async function enviar(arquivos: File | File[] | null) {
    const proximo = Array.isArray(arquivos) ? (arquivos[0] ?? null) : arquivos
    setArquivo(proximo)
    if (!proximo) return
    setOcupado(true)
    setErro("")
    try {
      const corpo = new FormData()
      corpo.set("logo", proximo)
      const resposta = await fetch("/api/v1/negocio/logo", { method: "POST", body: corpo })
      const dados = await resposta.json()
      if (!resposta.ok) throw new ErroApi(resposta.status, dados.code ?? "ERRO", dados.error ?? "Não foi possível atualizar o logo.", dados.details)
      setArquivo(null)
      showToast({ body: "Logo atualizado", uniqueID: "logo-atualizado" })
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar o logo.")
    } finally {
      setOcupado(false)
    }
  }

  async function remover() {
    setOcupado(true)
    setErro("")
    try {
      const resposta = await fetch("/api/v1/negocio/logo", { method: "DELETE" })
      const dados = await resposta.json()
      if (!resposta.ok) throw new ErroApi(resposta.status, dados.code ?? "ERRO", dados.error ?? "Não foi possível remover o logo.", dados.details)
      showToast({ body: "Logo removido", uniqueID: "logo-removido" })
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível remover o logo.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3}>
      <Avatar src={logoUrl ?? ""} name={nomeDoNegocio} alt={`Logo de ${nomeDoNegocio}`} shape="rounded" size="xl" tooltip={false} />
      <FileInput
        label="Logo"
        value={arquivo}
        onChange={(arquivos) => void enviar(arquivos)}
        accept="image/png,image/jpeg,image/webp"
        maxSize={2 * 1024 * 1024}
        description="PNG, JPEG ou WebP de até 2 MB. A imagem é otimizada antes de aparecer no painel e nas etiquetas."
        isDisabled={!podeEditar}
        isLoading={ocupado}
      />
      {logoUrl ? <Button label="Remover logo" variant="secondary" onClick={() => void remover()} isDisabled={!podeEditar || ocupado} /> : null}
      {erro ? <Text>{erro}</Text> : null}
    </VStack>
  )
}
