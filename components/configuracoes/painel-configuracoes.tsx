"use client"

import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { TabList, Tab } from "@astryxdesign/core/TabList"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { FormularioConfiguracoes, type InicialConfiguracoes } from "./formulario-configuracoes"
import { SecaoPrecosMargem, type ConfigFinanceiraUI } from "./secao-precos-margem"
import { CustosIndiretos } from "./custos-indiretos"

type Custo = { id: string; nome: string; tipo: string; valorMensalCentavos: number; ativo: boolean }

interface Props {
  negocioInicial: InicialConfiguracoes & { onboardingConcluido: boolean }
  financeiroInicial: ConfigFinanceiraUI
  custosInicial: Custo[]
}

export function PainelConfiguracoes({ negocioInicial, financeiroInicial, custosInicial }: Props) {
  const [abaAtiva, setAbaAtiva] = useState("negocio")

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
              <Tab value="negocio" label="Negócio" />
              <Tab value="precos" label="Preços e margem" />
              <Tab value="custos" label="Custos indiretos" />
            </TabList>

            {abaAtiva === "negocio" && (
              <FormularioConfiguracoes
                inicial={negocioInicial}
                podeEditar={true}
                onboardingConcluido={negocioInicial.onboardingConcluido}
              />
            )}

            {abaAtiva === "precos" && (
              <SecaoPrecosMargem inicial={financeiroInicial} podeEditar={true} />
            )}

            {abaAtiva === "custos" && (
              <CustosIndiretos inicial={custosInicial} />
            )}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
