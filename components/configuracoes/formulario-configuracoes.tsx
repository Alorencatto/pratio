"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel } from "@astryxdesign/core/Layout"
import { List, ListItem } from "@astryxdesign/core/List"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Heading } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { BannerDeErro, mensagemGeralDoErro } from "@/components/auth/erro-do-formulario"
import { atualizar } from "@/lib/http/cliente"
import type { TipoOperacao } from "@/lib/generated/prisma/enums"
import { esquemaFormularioConfiguracao, type DadosFormularioConfiguracao } from "@/lib/schemas/negocio"

import { SecaoEntrega, SecaoLinguagem, SecaoMarca, SecaoModulos, SecaoNegocio, SecaoPagamento, type Valores } from "./secoes"

type Secao = "negocio" | "marca" | "linguagem" | "pagamento" | "entrega" | "modulos"

const SECOES: { id: Secao; titulo: string; campos: string[] }[] = [
  { id: "negocio", titulo: "Negócio", campos: ["descricao", "email", "telefone", "whatsapp"] },
  { id: "marca", titulo: "Marca", campos: ["corPrimaria", "politicasComerciais"] },
  { id: "linguagem", titulo: "Linguagem", campos: ["termos"] },
  { id: "pagamento", titulo: "Pagamento", campos: ["chavePix", "pixNomeRecebedor", "pixCidadeRecebedor", "sinalPadraoPercentual"] },
  {
    id: "entrega",
    titulo: "Entrega e pedidos",
    campos: ["aceitaRetirada", "aceitaEntrega", "taxaEntregaPadraoCentavos", "pedidoMinimoCentavos", "antecedenciaMinimaHoras", "horarioCorte"],
  },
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
  const isNarrow = useMediaQuery("(max-width: 768px)")
  // No celular a navegação é de duas telas: menu, depois a seção com botão de voltar. No desktop, menu lateral fixo.
  const [secao, setSecao] = useState<Secao | null>("negocio")
  const [erroGeral, setErroGeral] = useState("")

  const {
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { isSubmitting },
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

  const ativa = SECOES.find((s) => s.id === secao)
  const menu = (
    <List density="spacious">
      {SECOES.map((s) => (
        <ListItem
          key={s.id}
          label={s.titulo}
          isSelected={!isNarrow && secao === s.id}
          onClick={() => setSecao(s.id)}
        />
      ))}
    </List>
  )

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
      case "modulos":
        return <SecaoModulos {...props} />
    }
  }

  const mostrandoMenu = isNarrow && secao === null

  return (
    <form onSubmit={handleSubmit(salvar)} noValidate>
      <Layout
        contentWidth={640}
        start={isNarrow || !ativa ? undefined : <LayoutPanel hasDivider padding={0}>{menu}</LayoutPanel>}
        header={
          <LayoutHeader hasDivider>
            <HStack gap={3} vAlign="center">
              {isNarrow && secao !== null ? <Button label="Voltar" variant="ghost" onClick={() => setSecao(null)} /> : null}
              <Heading level={1}>{mostrandoMenu || !isNarrow ? "Configurações" : (ativa?.titulo ?? "")}</Heading>
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main">
            {mostrandoMenu ? (
              menu
            ) : (
              <VStack gap={5}>
                <BannerDeErro mensagem={erroGeral} />
                {onboardingConcluido ? null : (
                  <Banner
                    status="info"
                    title="Termine a configuração inicial"
                    description="Ainda faltam alguns passos para o seu negócio ficar pronto."
                    collapsible={false}
                    endContent={<Button label="Continuar" href="/onboarding" variant="secondary" size="sm" />}
                  />
                )}
                {conteudo()}
              </VStack>
            )}
          </LayoutContent>
        }
        footer={
          mostrandoMenu ? undefined : (
            <LayoutFooter hasDivider>
              <Button
                label="Salvar alterações"
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                isDisabled={!podeEditar}
              />
            </LayoutFooter>
          )
        }
      />
    </form>
  )
}
