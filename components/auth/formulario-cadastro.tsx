"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@astryxdesign/core/Button"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"

import { CampoTexto } from "@/components/comuns/campo-texto"
import { DOCUMENTOS_LEGAIS } from "@/lib/config/documentos-legais"
import { postar } from "@/lib/http/cliente"
import { esquemaCadastro } from "@/lib/schemas/auth"

import { BannerDeErro, mensagemGeralDoErro } from "./erro-do-formulario"

/** Valores do formulário: `aceiteTermos` começa falso; o Zod só aceita `true`. */
interface Valores {
  nomeNegocio: string
  nome: string
  email: string
  senha: string
  aceiteTermos: boolean
}

export function FormularioCadastro() {
  const router = useRouter()
  const [erroGeral, setErroGeral] = useState("")
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Valores>({
    // `aceiteTermos` é `z.literal(true)` no schema e `boolean` no formulário; o zodResolver não aceita essa diferença de tipos.
    resolver: zodResolver(esquemaCadastro) as never,
    defaultValues: { nomeNegocio: "", nome: "", email: "", senha: "", aceiteTermos: false },
  })

  async function enviar(dados: Valores) {
    setErroGeral("")
    try {
      await postar("/api/auth/cadastro", dados)
      router.replace("/hoje")
      router.refresh()
    } catch (erro) {
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof Valores, { message: mensagem })))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate>
      <VStack gap={4}>
        <BannerDeErro mensagem={erroGeral} />
        <CampoTexto control={control} name="nomeNegocio" label="Nome do negócio" autoComplete="organization" placeholder="Ex.: Doces da Ana" />
        <CampoTexto control={control} name="nome" label="Seu nome" autoComplete="name" />
        <CampoTexto control={control} name="email" label="E-mail" type="email" autoComplete="email" />
        <CampoTexto
          control={control}
          name="senha"
          label="Senha"
          type="password"
          autoComplete="new-password"
          description="Pelo menos 10 caracteres, com letra e número."
        />
        <Controller
          control={control}
          name="aceiteTermos"
          render={({ field, fieldState }) => (
            <CheckboxInput
              label={`Li e aceito os termos de uso (${DOCUMENTOS_LEGAIS.versaoTermos}) e a política de privacidade (${DOCUMENTOS_LEGAIS.versaoPrivacidade})`}
              value={field.value}
              onChange={field.onChange}
              status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Aceite os termos." } : undefined}
            />
          )}
        />
        <Text type="supporting" color="secondary">
          Consulte os{" "}
          <Link href={DOCUMENTOS_LEGAIS.urlTermos} type="supporting">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href={DOCUMENTOS_LEGAIS.urlPrivacidade} type="supporting">
            Política de Privacidade e DPA
          </Link>
          .
        </Text>
        <Button label="Criar conta" type="submit" variant="primary" size="lg" isLoading={isSubmitting} />
        <VStack hAlign="center">
          <Text type="supporting" color="secondary">
            Já tem conta?{" "}
            <Link href="/login" type="supporting">
              Entrar
            </Link>
          </Text>
        </VStack>
      </VStack>
    </form>
  )
}
