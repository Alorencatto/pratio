"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Spinner } from "@astryxdesign/core/Spinner"
import { VStack } from "@astryxdesign/core/VStack"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { postar } from "@/lib/http/cliente"

type Estado = "confirmando" | "confirmado" | "invalido"

/** Confirma o e-mail ao abrir o link (POST; o link em si não altera nada ao ser pré-carregado). */
export function ConfirmacaoDeEmail() {
  const token = useSearchParams().get("token") ?? ""
  const [estado, setEstado] = useState<Estado>(token ? "confirmando" : "invalido")
  const jaEnviou = useRef(false)

  useEffect(() => {
    if (!token || jaEnviou.current) return
    jaEnviou.current = true
    postar("/api/auth/verificar-email", { token })
      .then(() => setEstado("confirmado"))
      .catch(() => setEstado("invalido"))
  }, [token])

  if (estado === "confirmando") return <Spinner label="Confirmando seu e-mail" size="lg" />
  if (estado === "confirmado") {
    return (
      <VStack gap={4}>
        <Banner status="success" title="E-mail confirmado" description="Tudo certo com a sua conta." />
        <Button label="Continuar" href="/hoje" variant="primary" size="lg" />
      </VStack>
    )
  }
  return (
    <VStack gap={4}>
      <Banner status="error" title="Link inválido ou expirado" description="Entre na sua conta para pedir um novo e-mail de confirmação." />
      <Button label="Ir para o login" href="/login" variant="secondary" size="lg" />
    </VStack>
  )
}
