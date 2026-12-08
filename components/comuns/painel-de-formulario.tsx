import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"
import { useState } from "react"
import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"

interface PainelDeFormularioProps {
  titulo: string
  /** Ações secundárias do cabeçalho (ex.: Voltar). */
  acoes?: ReactNode
  /** Resumo de erros do envio (GOV.UK): ocupa a largura toda, acima do trabalho. */
  erros?: ReactNode
  /** 1. Identidade: nome, unidade, categoria. */
  identidade: ReactNode
  /** Rótulo da primeira região quando o formulário usa abas. */
  rotuloDaIdentidade?: string
  /** Nutrição do item. Vira aba própria para não ficar escondida no fim do formulário. */
  nutricao?: ReactNode
  rotuloDaNutricao?: string
  /** Ingredientes e alergênicos do rótulo (produto). */
  rotulo?: ReactNode
  rotuloDoRotulo?: string
  /** 2. Trabalho: composição ou itens, com a lista rolando na própria região. */
  trabalho: ReactNode
  rotuloDoTrabalho: string
  /** 3. Resumo de custo e preço, com Salvar: fica ao lado do trabalho, sempre visível no desktop. */
  resumo: ReactNode
  rotuloDoResumo: string
  /** 4. O que o cliente vê (descrição, foto, rotulagem): abaixo. */
  cliente?: ReactNode
  rotuloDoCliente?: string
  /** Layout alternativo para formulários que agrupam o conteúdo em abas. */
  abas?: ReactNode
  conteudo?: ReactNode
  /** Exibe as quatro regiões semânticas em abas, mantendo um único comando de salvar. */
  usarAbas?: boolean
  /** Aba controlada pelo formulário (jornada guiada). Sem isso, começa em identificação. */
  abaAtiva?: string
  aoMudarAba?: (id: string) => void
}

/**
 * Esqueleto dos formulários do painel do produtor no desktop (ADR 0038).
 * A ordem no DOM é a ordem da tarefa e a do Tab; a grade em `globals.css` só posiciona.
 * Abaixo de 1024 px vira uma coluna na mesma ordem, com o resumo no fluxo (nada fixo cobrindo campo).
 */
export function PainelDeFormulario({
  titulo,
  acoes,
  erros,
  identidade,
  rotuloDaIdentidade = "Identificação",
  nutricao,
  rotuloDaNutricao = "Nutrição",
  rotulo,
  rotuloDoRotulo = "Rótulo",
  trabalho,
  rotuloDoTrabalho,
  resumo,
  rotuloDoResumo,
  cliente,
  rotuloDoCliente = "O que o cliente vê",
  abas,
  conteudo,
  usarAbas = false,
  abaAtiva: abaControlada,
  aoMudarAba,
}: PainelDeFormularioProps) {
  const [abaInterna, setAbaInterna] = useState(abaControlada ?? "identidade")
  const abaAtiva = abaControlada ?? abaInterna
  const mudarAba = aoMudarAba ?? setAbaInterna
  const regioes = [
    { id: "identidade", label: rotuloDaIdentidade, conteudo: <VStack gap={3}>{identidade}</VStack> },
    { id: "trabalho", label: rotuloDoTrabalho, conteudo: <VStack gap={3}>{trabalho}</VStack> },
    ...(nutricao ? [{ id: "nutricao", label: rotuloDaNutricao, conteudo: <VStack gap={3}>{nutricao}</VStack> }] : []),
    ...(rotulo ? [{ id: "rotulo", label: rotuloDoRotulo, conteudo: <VStack gap={3}>{rotulo}</VStack> }] : []),
    { id: "resumo", label: rotuloDoResumo, conteudo: <VStack gap={3}>{resumo}</VStack> },
    ...(cliente ? [{ id: "cliente", label: rotuloDoCliente, conteudo: <VStack gap={3}>{cliente}</VStack> }] : []),
  ]
  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" justify="between" wrap="wrap">
            <Heading level={1}>{titulo}</Heading>
            {acoes}
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent>
          {abas && conteudo ? (
            <VStack gap={4}>{erros}{abas}{conteudo}</VStack>
          ) : usarAbas ? (
            <VStack gap={4}>
              {erros}
              <AbasDeFormulario abas={regioes} ativa={abaAtiva} aoMudar={mudarAba}>
                {regioes.find((regiao) => regiao.id === abaAtiva)?.conteudo}
              </AbasDeFormulario>
            </VStack>
          ) : (
            <section className="pratio-painel-form">
              {erros ? <section className="pratio-painel-form__erros">{erros}</section> : null}
              <section aria-label={rotuloDaIdentidade} className="pratio-painel-form__identidade">
                <VStack gap={3}>{identidade}</VStack>
              </section>
              <section aria-label={rotuloDoTrabalho} className="pratio-painel-form__trabalho">
                <VStack gap={3}>{trabalho}</VStack>
              </section>
              {nutricao ? (
                <section aria-label={rotuloDaNutricao} className="pratio-painel-form__nutricao">
                  <VStack gap={3}>{nutricao}</VStack>
                </section>
              ) : null}
              {rotulo ? (
                <section aria-label={rotuloDoRotulo} className="pratio-painel-form__rotulo">
                  <VStack gap={3}>{rotulo}</VStack>
                </section>
              ) : null}
              <aside aria-label={rotuloDoResumo} className="pratio-painel-form__resumo">
                <VStack gap={3}>{resumo}</VStack>
              </aside>
              {cliente ? (
                <section aria-label={rotuloDoCliente} className="pratio-painel-form__cliente">
                  <VStack gap={3}>{cliente}</VStack>
                </section>
              ) : null}
            </section>
          )}
        </LayoutContent>
      }
    />
  )
}
