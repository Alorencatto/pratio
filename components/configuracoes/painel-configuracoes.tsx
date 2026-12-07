"use client"

import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { TabList, Tab } from "@astryxdesign/core/TabList"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { FormularioConfiguracoes, type InicialConfiguracoes } from "./formulario-configuracoes"
import { SecaoPrecosMargem, type ConfigFinanceiraUI } from "./secao-precos-margem"
import { CustosIndiretos } from "./custos-indiretos"
import { SecaoAcoesAssistente } from "./secao-acoes-assistente"
import { SecaoUsoAssistente } from "./secao-uso-assistente"
import { SecaoAssistente } from "./secao-assistente"
import { SecaoFuncionamento } from "./secao-funcionamento"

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
  vinculosInicial: VinculoInicial[]
  /** Só o Dono edita negócio, preços e custos; os demais veem só o Assistente. */
  podeEditarNegocio: boolean
  podeVerUsoAssistente: boolean
  funcionamentoInicial: { diasFuncionamento: number[]; capacidadePedidosDia: number | null; capacidadeUnidadesDia: number | null; bloqueios: { id: string; inicio: string; fim: string; motivo: string }[] } | null
}

export function PainelConfiguracoes({
  negocioInicial,
  financeiroInicial,
  vinculosInicial,
  podeEditarNegocio,
  podeVerUsoAssistente,
  funcionamentoInicial,
}: Props) {
  const [abaAtiva, setAbaAtiva] = useState(podeEditarNegocio ? "negocio" : funcionamentoInicial ? "funcionamento" : "assistente")
  const [abaAssistente, setAbaAssistente] = useState("vinculos")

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
              {funcionamentoInicial ? <Tab value="funcionamento" label="Funcionamento" /> : null}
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

            {abaAtiva === "custos" && podeEditarNegocio ? <CustosIndiretos /> : null}

            {abaAtiva === "funcionamento" && funcionamentoInicial ? <SecaoFuncionamento inicial={funcionamentoInicial} /> : null}

            {abaAtiva === "assistente" ? (
              <VStack gap={5}>
                <TabList value={abaAssistente} onChange={setAbaAssistente}>
                  <Tab value="vinculos" label="Vínculos" />
                  <Tab value="acoes" label="Ações" />
                  {podeVerUsoAssistente ? <Tab value="uso" label="Uso" /> : null}
                </TabList>
                {abaAssistente === "vinculos" ? <SecaoAssistente inicial={vinculosInicial} /> : null}
                {abaAssistente === "acoes" ? (
                  <SecaoAcoesAssistente podeFiltrarMembros={podeVerUsoAssistente} />
                ) : null}
                {abaAssistente === "uso" && podeVerUsoAssistente ? <SecaoUsoAssistente /> : null}
              </VStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
