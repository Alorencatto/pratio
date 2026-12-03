"use client"

import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Tab, TabList } from "@astryxdesign/core/TabList"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

export interface AbaDeFormulario {
  id: string
  label: string
  temErro?: boolean
  descricao?: string
}

export function AbasDeFormulario({
  abas,
  ativa,
  aoMudar,
  children,
}: {
  abas: AbaDeFormulario[]
  ativa: string
  aoMudar: (id: string) => void
  children: ReactNode
}) {
  const aba = abas.find((item) => item.id === ativa) ?? abas[0]
  if (!aba) return null
  const painelId = `formulario-painel-${aba.id}`

  return (
    <VStack gap={4}>
      <TabList value={aba.id} onChange={aoMudar} role="tablist" overflow="scroll" hasDivider>
        {abas.map((item) => (
          <Tab
            key={item.id}
            value={item.id}
            label={item.label}
            panelId={`formulario-painel-${item.id}`}
            endContent={item.temErro ? <StatusDot variant="error" label="Erro" /> : undefined}
          />
        ))}
      </TabList>
      <section id={painelId} role="tabpanel" aria-label={aba.label} tabIndex={0}>
        <VStack gap={3}>
          {aba.descricao ? <Text type="supporting" color="secondary">{aba.descricao}</Text> : null}
          {children}
        </VStack>
      </section>
    </VStack>
  )
}
