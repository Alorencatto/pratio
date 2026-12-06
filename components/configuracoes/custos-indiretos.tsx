"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

/** Redirecionamento: custos indiretos saíram de Configurações para o Financeiro (RF-906 / ADR 0075). */
export function CustosIndiretos() {
  return (
    <VStack gap={3}>
      <Banner
        title="Custos indiretos agora ficam no Financeiro"
        description="Cadastre valores mensais com vigência, histórico e acompanhe o fechamento do período."
        status="info"
        collapsible={false}
      />
      <Text color="secondary">
        Use a lista de custos indiretos para editar energia, água, aluguel e demais despesas. O rateio de precificação e o
        fechamento usam os valores vigentes no mês.
      </Text>
      <Button label="Abrir custos indiretos" href="/financeiro/custos-indiretos" variant="primary" />
    </VStack>
  )
}
