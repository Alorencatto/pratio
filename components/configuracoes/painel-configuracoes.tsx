"use client"

import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { TabList, Tab } from "@astryxdesign/core/TabList"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { FormularioConfiguracoes, type InicialConfiguracoes } from "./formulario-configuracoes"
import { SecaoPrecosMargem, type ConfigFinanceiraUI } from "./secao-precos-margem"
import { CustosIndiretos } from "./custos-indiretos"
import { SecaoUsoAssistente } from "./secao-uso-assistente"
import { SecaoAssistente } from "./secao-assistente"

type Custo = { id: string; nome: string; tipo: string; valorMensalCentavos: number; ativo: boolean }

type VinculoInicial = {
  id: string
  canal: "TELEGRAM" | "WHATSAPP"
  usuarioCanal: string
  chatId: string
  resumoDiarioAtivo: boolean
  createdAt: string
  usuario: { id: string; nome: string; email: string }
}

interface Props {
  negocioInicial: InicialConfiguracoes & { onboardingConcluido: boolean }
  financeiroInicial: ConfigFinanceiraUI
  custosInicial: Custo[]
  vinculosInicial: VinculoInicial[]
  /** Só o Dono edita negócio, preços e custos; os demais veem só o Assistente. */
  podeEditarNegocio: boolean
  podeVerUsoAssistente: boolean
}

export function PainelConfiguracoes({
  negocioInicial,
  financeiroInicial,
  custosInicial,
  vinculosInicial,
  podeEditarNegocio,
  podeVerUsoAssistente,
}: Props) {
  const [abaAtiva, setAbaAtiva] = useState(podeEditarNegocio ? "negocio" : "assistente")

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <Heading level={1}>Configurações</Heading>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            <TabList value={abaAtiva} onChange={setAbaAtiva}>
              {podeEditarNegocio ? <Tab value="negocio" label="Negócio" /> : null}
              {podeEditarNegocio ? <Tab value="precos" label="Preços e margem" /> : null}
              {podeEditarNegocio ? <Tab value="custos" label="Custos indiretos" /> : null}
              <Tab value="assistente" label="Assistente" />
            </TabList>

            {abaAtiva === "negocio" && podeEditarNegocio ? (
              <FormularioConfiguracoes
                inicial={negocioInicial}
                podeEditar={true}
                onboardingConcluido={negocioInicial.onboardingConcluido}
              />
            ) : null}

            {abaAtiva === "precos" && podeEditarNegocio ? (
              <SecaoPrecosMargem inicial={financeiroInicial} podeEditar={true} />
            ) : null}

            {abaAtiva === "custos" && podeEditarNegocio ? (
              <CustosIndiretos inicial={custosInicial} />
            ) : null}

            {abaAtiva === "assistente" ? (
              <VStack gap={5}>
                <SecaoAssistente inicial={vinculosInicial} />
                {podeVerUsoAssistente ? <SecaoUsoAssistente /> : null}
              </VStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
