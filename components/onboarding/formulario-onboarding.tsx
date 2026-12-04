"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout"
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { CampoTexto } from "@/components/comuns/campo-texto"
import { TIPOS_DE_OPERACAO, TIPOS_DE_OPERACAO_LISTA } from "@/lib/config/tipos-operacao"
import { BannerDeErro, mensagemGeralDoErro } from "@/components/auth/erro-do-formulario"
import { ErroApi, consultar, postar } from "@/lib/http/cliente"
import { esquemaOnboarding, type DadosOnboarding } from "@/lib/schemas/negocio"
import type { ProgressoDeAtivacao } from "@/lib/services/onboarding"
import type { TipoOperacao } from "@/lib/generated/prisma/enums"

import { ChecklistDeAtivacao } from "./checklist-de-ativacao"

interface Inicial {
  nomeNegocio: string
  slug: string
  tipoOperacao: TipoOperacao
}

type Disponibilidade = { estado: "verificando" | "livre" | "ocupado"; mensagem: string }

const MENSAGEM_POR_MOTIVO: Record<string, string> = {
  FORMATO: "Use de 3 a 40 letras minúsculas, números e hífens.",
  RESERVADO: "Esse endereço é reservado pelo sistema.",
  EM_USO: "Esse endereço já está em uso. Escolha outro.",
}

const PASSOS = ["Seu negócio", "Próximos passos"]

/** RF-003: onboarding em dois passos (negócio, depois o checklist). Layout do template `form-wizard-vertical`, sem a régua lateral. */
export function FormularioOnboarding({
  inicial,
  jaConcluido,
  progresso,
}: {
  inicial: Inicial
  jaConcluido: boolean
  progresso: ProgressoDeAtivacao
}) {
  const router = useRouter()
  const [passo, setPasso] = useState(0)
  const [erroGeral, setErroGeral] = useState("")
  // Última resposta do servidor, com o slug a que se refere. Se não bate com o slug atual, está verificando.
  const [consulta, setConsulta] = useState<(Disponibilidade & { slug: string }) | null>(null)

  const {
    control,
    handleSubmit,
    setError,
    trigger,
    formState: { isSubmitting },
  } = useForm<DadosOnboarding>({
    resolver: zodResolver(esquemaOnboarding),
    defaultValues: { nomeNegocio: inicial.nomeNegocio, slug: inicial.slug, tipoOperacao: inicial.tipoOperacao },
  })

  const slug = (useWatch({ control, name: "slug" }) ?? "").trim().toLowerCase()
  const disponibilidade: Disponibilidade = !slug
    ? { estado: "livre", mensagem: "" }
    : consulta?.slug === slug
      ? { estado: consulta.estado, mensagem: consulta.mensagem }
      : { estado: "verificando", mensagem: "Verificando…" }

  // Confere o endereço enquanto o produtor digita (com espera, para não consultar a cada tecla).
  useEffect(() => {
    if (jaConcluido || !slug) return
    const espera = setTimeout(async () => {
      try {
        const r = await consultar<{ disponivel: boolean; motivo?: string }>(
          `/api/v1/negocio/slug-disponivel?slug=${encodeURIComponent(slug)}`,
        )
        setConsulta(
          r.disponivel
            ? { slug, estado: "livre", mensagem: "Endereço disponível." }
            : { slug, estado: "ocupado", mensagem: MENSAGEM_POR_MOTIVO[r.motivo ?? "FORMATO"] ?? "Endereço indisponível." },
        )
      } catch {
        setConsulta({ slug, estado: "ocupado", mensagem: "Não foi possível verificar agora. Tente de novo." })
      }
    }, 400)
    return () => clearTimeout(espera)
  }, [slug, jaConcluido])

  async function avancar() {
    const ok = await trigger(["nomeNegocio", "slug", "tipoOperacao"])
    if (!ok || disponibilidade.estado !== "livre") return
    setErroGeral("")
    setPasso(1)
  }

  async function concluir(dados: DadosOnboarding) {
    setErroGeral("")
    try {
      await postar("/api/v1/negocio/onboarding", dados)
      router.replace("/hoje")
      router.refresh()
    } catch (erro) {
      if (erro instanceof ErroApi && erro.code === "SLUG_EM_USO") {
        setError("slug", { message: erro.message })
        setPasso(0)
        return
      }
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof DadosOnboarding, { message: mensagem })))
    }
  }

  if (jaConcluido) {
    return (
      <VStack gap={4} maxWidth={640}>
        <Banner
          status="success"
          title="A configuração inicial já foi concluída"
          description="Ajuste os dados do negócio, a marca e os módulos em Configurações."
          container="section"
          collapsible={false}
        />
        <Button label="Ir para Configurações" href="/configuracoes" variant="primary" size="lg" />
      </VStack>
    )
  }

  const enviar = handleSubmit(concluir)

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault()
        if (passo === 0) void avancar()
        else void enviar(evento)
      }}
    >
    <Layout
      contentWidth={640}
      header={
        <LayoutHeader hasDivider>
          <VStack gap={4}>
            <Heading level={1}>Configure seu negócio</Heading>
            <Stepper activeStep={passo} orientation="horizontal" label="Progresso da configuração">
              {PASSOS.map((titulo, i) => (
                <Step key={titulo} step={i} label={titulo} />
              ))}
            </Stepper>
          </VStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
            <VStack gap={6}>
              <BannerDeErro mensagem={erroGeral} />
              {passo === 0 ? (
                <VStack gap={5}>
                  <CampoTexto control={control} name="nomeNegocio" label="Nome do negócio" placeholder="Ex.: Doces da Ana" />
                  <Controller
                    control={control}
                    name="slug"
                    render={({ field, fieldState }) => (
                      <TextInput
                        label="Identificador do negócio"
                        description="Endereço interno único do seu negócio no Pratio (não pode ser alterado depois)."
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        size="lg"
                        status={
                          fieldState.error
                            ? { type: "error", message: fieldState.error.message ?? "Endereço inválido." }
                            : disponibilidade.mensagem
                              ? {
                                  type: disponibilidade.estado === "livre" ? "success" : "error",
                                  message: disponibilidade.mensagem,
                                }
                              : undefined
                        }
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="tipoOperacao"
                    render={({ field, fieldState }) => (
                      <RadioList
                        label="Tipo de operação"
                        description="Define os módulos e os padrões iniciais. Você ajusta depois."
                        value={field.value}
                        onChange={(valor) => field.onChange(valor as TipoOperacao)}
                        status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Escolha uma opção." } : undefined}
                      >
                        {TIPOS_DE_OPERACAO_LISTA.map((tipo) => (
                          <RadioListItem
                            key={tipo}
                            value={tipo}
                            label={TIPOS_DE_OPERACAO[tipo].rotulo}
                            description={TIPOS_DE_OPERACAO[tipo].descricao}
                          />
                        ))}
                      </RadioList>
                    )}
                  />
                </VStack>
              ) : (
                <ChecklistDeAtivacao progresso={progresso} />
              )}
            </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <HStack gap={3} vAlign="center">
            {passo === 1 ? (
              <Button label="Voltar" variant="secondary" size="lg" onClick={() => setPasso(0)} />
            ) : null}
            <StackItem size="fill" />
            {passo === 0 ? (
              <Button
                key="continuar"
                label="Continuar"
                variant="primary"
                size="lg"
                onClick={avancar}
                isDisabled={disponibilidade.estado === "verificando"}
              />
            ) : (
              <Button
                key="concluir"
                label="Concluir configuração"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                onClick={() => void enviar()}
              />
            )}
          </HStack>
        </LayoutFooter>
      }
    />
    </form>
  )
}
