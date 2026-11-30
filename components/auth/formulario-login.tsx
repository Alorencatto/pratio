"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { CampoTexto } from "@/components/comuns/campo-texto"
import { destinoSeguro } from "@/lib/auth/destino"
import { postar } from "@/lib/http/cliente"
import { esquemaLogin, type DadosLogin } from "@/lib/schemas/auth"

import { BannerDeErro, mensagemGeralDoErro } from "./erro-do-formulario"

export function FormularioLogin() {
  const router = useRouter()
  const destino = destinoSeguro(useSearchParams().get("destino"))
  const [erroGeral, setErroGeral] = useState("")
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<DadosLogin>({ resolver: zodResolver(esquemaLogin), defaultValues: { email: "", senha: "" } })

  async function enviar(dados: DadosLogin) {
    setErroGeral("")
    try {
      await postar("/api/auth/login", dados)
      router.replace(destino)
      router.refresh()
    } catch (erro) {
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof DadosLogin, { message: mensagem })))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate>
      <VStack gap={4}>
        <BannerDeErro mensagem={erroGeral} />
        <CampoTexto control={control} name="email" label="E-mail" type="email" autoComplete="email" />
        <CampoTexto control={control} name="senha" label="Senha" type="password" autoComplete="current-password" />
        <VStack hAlign="end">
          <Link href="/esqueci-senha" size="sm" color="secondary" type="supporting">
            Esqueci minha senha
          </Link>
        </VStack>
        <Button label="Entrar" type="submit" variant="primary" size="lg" isLoading={isSubmitting} />
        <VStack hAlign="center">
          <Text type="supporting" color="secondary">
            Ainda não tem conta?{" "}
            <Link href="/cadastro" type="supporting">
              Criar conta
            </Link>
          </Text>
        </VStack>
      </VStack>
    </form>
  )
}
