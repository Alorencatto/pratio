"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, useSearchParams } from "next/navigation"
import { useState, type FormEvent } from "react"

import { ErroApi, postar } from "@/lib/http/cliente"

/** Aceite de convite do piloto fechado (RF-010 / #27). */
export function FormularioAceitarConvite() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""

  const [nome, setNome] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro("")
    if (!token) {
      setErro("Link de convite ausente ou inválido.")
      return
    }
    setEnviando(true)
    try {
      const resposta = await postar<{ destino: string }>("/api/auth/aceitar-convite", {
        token,
        nome,
        senha,
      })
      router.replace(resposta.destino || "/onboarding")
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível aceitar o convite.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar}>
      <VStack gap={4}>
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        <TextInput
          label="Seu nome"
          value={nome}
          onChange={setNome}
          size="lg"
          isRequired
        />
        <TextInput
          label="Crie sua senha (mínimo 8 caracteres)"
          type="password"
          value={senha}
          onChange={setSenha}
          size="lg"
          isRequired
        />
        <Button
          label="Ativar conta e entrar"
          type="submit"
          variant="primary"
          size="lg"
          isLoading={enviando}
          isDisabled={!token || nome.trim().length < 2 || senha.length < 8}
        />
      </VStack>
    </form>
  )
}
