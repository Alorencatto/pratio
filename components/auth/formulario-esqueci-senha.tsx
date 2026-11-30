"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { CampoTexto } from "@/components/comuns/campo-texto"
import { postar } from "@/lib/http/cliente"
import { esquemaEsqueciSenha } from "@/lib/schemas/auth"

import { BannerDeErro, mensagemGeralDoErro } from "./erro-do-formulario"

interface Valores {
  email: string
}

export function FormularioEsqueciSenha() {
  const [erroGeral, setErroGeral] = useState("")
  const [enviado, setEnviado] = useState(false)
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Valores>({ resolver: zodResolver(esquemaEsqueciSenha), defaultValues: { email: "" } })

  async function enviar(dados: Valores) {
    setErroGeral("")
    try {
      await postar("/api/auth/esqueci-senha", dados)
      setEnviado(true)
    } catch (erro) {
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof Valores, { message: mensagem })))
    }
  }

  if (enviado) {
    return (
      <VStack gap={4}>
        <Banner
          status="success"
          title="Verifique seu e-mail"
          description="Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha. O link vale por 1 hora."
        />
        <VStack hAlign="center">
          <Link href="/login" type="supporting">
            Voltar para o login
          </Link>
        </VStack>
      </VStack>
    )
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate>
      <VStack gap={4}>
        <BannerDeErro mensagem={erroGeral} />
        <CampoTexto control={control} name="email" label="E-mail" type="email" autoComplete="email" />
        <Button label="Enviar link" type="submit" variant="primary" size="lg" isLoading={isSubmitting} />
        <VStack hAlign="center">
          <Text type="supporting" color="secondary">
            Lembrou?{" "}
            <Link href="/login" type="supporting">
              Entrar
            </Link>
          </Text>
        </VStack>
      </VStack>
    </form>
  )
}
