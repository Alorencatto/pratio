"use client"

import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Heading } from "@astryxdesign/core/Text"
import { TabList, Tab } from "@astryxdesign/core/TabList"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import type { CanalAssistente } from "@/lib/generated/prisma/enums"
import { FormularioConfiguracoes, type InicialConfiguracoes } from "./formulario-configuracoes"
import { SecaoPrecosMargem, type ConfigFinanceiraUI } from "./secao-precos-margem"
import { SecaoAcoesAssistente } from "./secao-acoes-assistente"
import { SecaoUsoAssistente } from "./secao-uso-assistente"
import { SecaoAssistente } from "./secao-assistente"
import { SecaoMcp } from "./secao-mcp"
import { SecaoFuncionamento } from "./secao-funcionamento"
import {
  SecaoIntegracaoIfood,
  type MapeamentoIfood,
  type StatusConexaoIfood,
} from "./secao-integracao-ifood"

type VinculoInicial = {
  id: string
  canal: Exclude<CanalAssistente, "MCP">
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
  /** Só o Dono edita negócio e preços; os demais veem só o Assistente. */
  podeEditarNegocio: boolean
  podeVerUsoAssistente: boolean
  /** Dono/Gerente veem Integrações; só Dono revoga. */
  podeGerenciarIntegracoes: boolean
  podeRevogarIntegracoes: boolean
  ifoodInicial: {
    status: StatusConexaoIfood
    mapeamentos: MapeamentoIfood[]
    produtos: { value: string; label: string }[]
  } | null
  funcionamentoInicial: { diasFuncionamento: number[]; capacidadePedidosDia: number | null; capacidadeUnidadesDia: number | null; bloqueios: { id: string; inicio: string; fim: string; motivo: string }[] } | null
}

export function PainelConfiguracoes({
  negocioInicial,
  financeiroInicial,
  vinculosInicial,
  podeEditarNegocio,
  podeVerUsoAssistente,
  podeGerenciarIntegracoes,
  podeRevogarIntegracoes,
  ifoodInicial,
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
            <TabList value={abaAtiva} onChange={setAbaAtiva} overflow="scroll" hasDivider>
              {podeEditarNegocio ? <Tab value="negocio" label="Negócio" /> : null}
              {podeEditarNegocio ? <Tab value="precos" label="Preços e margem" /> : null}
              {funcionamentoInicial ? <Tab value="funcionamento" label="Funcionamento" /> : null}
              {podeGerenciarIntegracoes ? <Tab value="integracoes" label="Integrações" /> : null}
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

            {abaAtiva === "funcionamento" && funcionamentoInicial ? <SecaoFuncionamento inicial={funcionamentoInicial} /> : null}

            {abaAtiva === "integracoes" && podeGerenciarIntegracoes && ifoodInicial ? (
              <SecaoIntegracaoIfood
                podeRevogar={podeRevogarIntegracoes}
                statusInicial={ifoodInicial.status}
                mapeamentosInicial={ifoodInicial.mapeamentos}
                produtosInicial={ifoodInicial.produtos}
              />
            ) : null}

            {abaAtiva === "assistente" ? (
              <VStack gap={5}>
                <SegmentedControl label="Seção do assistente" value={abaAssistente} onChange={setAbaAssistente} size="sm">
                  <SegmentedControlItem value="vinculos" label="Vínculos" />
                  <SegmentedControlItem value="acoes" label="Ações" />
                  {podeVerUsoAssistente ? <SegmentedControlItem value="uso" label="Uso" /> : null}
                  {podeGerenciarIntegracoes ? (
                    <SegmentedControlItem value="mcp" label="Conectar IA (MCP)" />
                  ) : null}
                </SegmentedControl>
                {abaAssistente === "vinculos" ? <SecaoAssistente inicial={vinculosInicial} /> : null}
                {abaAssistente === "acoes" ? (
                  <SecaoAcoesAssistente podeFiltrarMembros={podeVerUsoAssistente} />
                ) : null}
                {abaAssistente === "uso" && podeVerUsoAssistente ? <SecaoUsoAssistente /> : null}
                {abaAssistente === "mcp" && podeGerenciarIntegracoes ? <SecaoMcp /> : null}
              </VStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
