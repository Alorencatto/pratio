"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"

import { excluir } from "@/lib/http/cliente"

export function AvisoDeSuporte({ negocio }: { negocio: string }) {
  const router = useRouter()
  const [erro, setErro] = useState(false)
  const [encerrando, setEncerrando] = useState(false)

  async function encerrar() {
    setEncerrando(true)
    setErro(false)
    try {
      const { destino } = await excluir<{ destino: string }>("/api/v1/plataforma/suporte")
      router.replace(destino)
      router.refresh()
    } catch {
      setEncerrando(false)
      setErro(true)
    }
  }

  return <Banner
    title={`Sessão de suporte em ${negocio}`}
    description={erro ? "Falha ao encerrar. Tente novamente." : "O acesso é temporário e permite consultar o negócio."}
    status={erro ? "error" : "warning"}
    collapsible={false}
    endContent={<Button label="Encerrar suporte" isLoading={encerrando} variant="secondary" onClick={() => void encerrar()} />}
  />
}
