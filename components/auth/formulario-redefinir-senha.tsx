"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { VStack } from "@astryxdesign/core/VStack"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { CampoTexto } from "@/components/comuns/campo-texto"
import { postar } from "@/lib/http/cliente"
import { esquemaRedefinirSenha } from "@/lib/schemas/auth"

import { BannerDeErro, mensagemGeralDoErro } from "./erro-do-formulario"

interface Valores {
  token: string
  senha: string
}

export function FormularioRedefinirSenha() {
  const token = useSearchParams().get("token") ?? ""
  const [erroGeral, setErroGeral] = useState("")
  const [concluido, setConcluido] = useState(false)
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Valores>({ resolver: zodResolver(esquemaRedefinirSenha), defaultValues: { token, senha: "" } })

  async function enviar(dados: Valores) {
    setErroGeral("")
    try {
      await postar("/api/auth/redefinir-senha", { token, senha: dados.senha })
      setConcluido(true)
    } catch (erro) {
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof Valores, { message: mensagem })))
    }
  }

  if (!token) {
    return (
      <VStack gap={4}>
        <Banner status="error" title="Link inválido" description="Peça um novo link de redefinição de senha." />
        <Link href="/esqueci-senha" type="supporting">
          Pedir novo link
        </Link>
      </VStack>
    )
  }

  if (concluido) {
    return (
      <VStack gap={4}>
        <Banner status="success" title="Senha alterada" description="Entre com a nova senha. Os outros acessos foram encerrados." />
        <Button label="Ir para o login" href="/login" variant="primary" size="lg" />
      </VStack>
    )
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate>
      <VStack gap={4}>
        <BannerDeErro mensagem={erroGeral} />
        <CampoTexto
          control={control}
          name="senha"
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          description="Pelo menos 10 caracteres, com letra e número."
        />
        <Button label="Salvar nova senha" type="submit" variant="primary" size="lg" isLoading={isSubmitting} />
      </VStack>
    </form>
  )
}
