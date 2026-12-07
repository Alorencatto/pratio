"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm, type FieldErrors } from "react-hook-form"

import { BannerDeErro, mensagemGeralDoErro } from "@/components/auth/erro-do-formulario"
import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"
import { atualizar } from "@/lib/http/cliente"
import type { TipoOperacao } from "@/lib/generated/prisma/enums"
import { esquemaFormularioConfiguracao, type DadosFormularioConfiguracao } from "@/lib/schemas/negocio"

import { SecaoEtiquetas, SecaoEntrega, SecaoLinguagem, SecaoMarca, SecaoModulos, SecaoNegocio, SecaoPagamento, type Valores } from "./secoes"

type Secao = "negocio" | "marca" | "linguagem" | "pagamento" | "entrega" | "etiquetas" | "modulos"

const SECOES: { id: Secao; titulo: string; campos: string[] }[] = [
  { id: "negocio", titulo: "Negócio", campos: ["documento", "descricao", "email", "telefone", "whatsapp"] },
  { id: "marca", titulo: "Marca", campos: ["corPrimaria", "politicasComerciais"] },
  { id: "linguagem", titulo: "Linguagem", campos: ["termos"] },
  { id: "pagamento", titulo: "Pagamento", campos: ["chavePix", "pixNomeRecebedor", "pixCidadeRecebedor", "sinalPadraoPercentual"] },
  {
    id: "entrega",
    titulo: "Entrega e pedidos",
    campos: ["aceitaRetirada", "aceitaEntrega", "taxaEntregaPadraoCentavos", "pedidoMinimoCentavos", "antecedenciaMinimaHoras", "horarioCorte"],
  },
  { id: "etiquetas", titulo: "Etiquetas", campos: ["mostrarPagamentoNaEtiqueta"] },
  { id: "modulos", titulo: "Módulos", campos: ["modulos"] },
]

/** Seção que contém o campo com erro (para levar o produtor até ele). */
function secaoDoCampo(campo: string): Secao {
  return SECOES.find((s) => s.campos.some((c) => campo === c || campo.startsWith(`${c}.`)))?.id ?? "negocio"
}

export interface InicialConfiguracoes {
  valores: DadosFormularioConfiguracao
  nomeDoNegocio: string
  slug: string
  tipoOperacao: TipoOperacao
  logoUrl: string | null
}

interface Props {
  inicial: InicialConfiguracoes
  podeEditar: boolean
  onboardingConcluido: boolean
}

/** RF-005 e RF-004: configuração do negócio, em seções. Usa o frame do template `settings-sidebar`. */
export function FormularioConfiguracoes({ inicial, podeEditar, onboardingConcluido }: Props) {
  const router = useRouter()
  const showToast = useToast()
  const [secao, setSecao] = useState<Secao>("negocio")
  const [erroGeral, setErroGeral] = useState("")

  const {
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquemaFormularioConfiguracao),
    defaultValues: inicial.valores,
  })

  async function salvar() {
    setErroGeral("")
    const { modulos, ...configuracao } = getValues()
    try {
      await atualizar("/api/v1/negocio", configuracao)
      await atualizar("/api/v1/negocio/modulos", modulos)
      showToast({ body: "Alterações salvas", uniqueID: "configuracoes-salvas" })
      router.refresh()
    } catch (erro) {
      let primeiroCampo: string | null = null
      const geral = mensagemGeralDoErro(erro, (campo, mensagem) => {
        primeiroCampo ??= campo
        setError(campo as keyof Valores, { message: mensagem })
      })
      if (primeiroCampo) {
        setSecao(secaoDoCampo(primeiroCampo))
        setErroGeral("Revise os campos destacados.")
      } else {
        setErroGeral(geral)
      }
    }
  }

  function tratarErros(errosDoFormulario: FieldErrors<Valores>) {
    const primeiroCampo = Object.keys(errosDoFormulario)[0]
    if (primeiroCampo) {
      setSecao(secaoDoCampo(primeiroCampo))
      setErroGeral("Revise os campos destacados.")
    }
  }

  const ativa = SECOES.find((s) => s.id === secao)

  function conteudo() {
    if (!ativa) return null
    const props = { control, podeEditar }
    switch (ativa.id) {
      case "negocio":
        return <SecaoNegocio {...props} nome={inicial.nomeDoNegocio} slug={inicial.slug} tipo={inicial.tipoOperacao} />
      case "marca":
        return <SecaoMarca {...props} nomeDoNegocio={inicial.nomeDoNegocio} logoUrl={inicial.logoUrl} />
      case "linguagem":
        return <SecaoLinguagem {...props} />
      case "pagamento":
        return <SecaoPagamento {...props} />
      case "entrega":
        return <SecaoEntrega {...props} />
      case "etiquetas":
        return <SecaoEtiquetas {...props} />
      case "modulos":
        return <SecaoModulos {...props} />
    }
  }

  return (
    <form onSubmit={handleSubmit(salvar, tratarErros)} noValidate>
      <VStack gap={5}>
        <BannerDeErro mensagem={erroGeral} />
        {onboardingConcluido ? null : (
          <Banner
            status="info"
            title="Termine a configuração inicial"
            description="Ainda faltam alguns passos para o seu negócio ficar pronto. Continue no assistente para ver o que falta."
            collapsible={false}
            endContent={<Button label="Continuar" href="/onboarding" variant="secondary" size="sm" />}
          />
        )}
        <AbasDeFormulario
          abas={SECOES.map((secaoDaAba) => ({
            id: secaoDaAba.id,
            label: secaoDaAba.titulo,
            temErro: Object.keys(errors).some((campo) => secaoDoCampo(campo) === secaoDaAba.id),
          }))}
          ativa={secao}
          aoMudar={(id) => setSecao(id as Secao)}
        >
          {ativa ? conteudo() : null}
        </AbasDeFormulario>
        <HStack gap={3} hAlign="end">
          <Button
            label="Salvar alterações"
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            isDisabled={!podeEditar}
          />
        </HStack>
      </VStack>
    </form>
  )
}
