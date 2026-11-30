import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { onboardingConcluido } from "@/lib/services/onboarding"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Hoje" }
// O layout do app lê a sessão e pode redirecionar (sem tenant -> /admin). Sem tempo de cache, a
// validação de navegação instantânea não conclui; o bloqueio no servidor é o esperado aqui.
export const instant = false

export default async function HojePage() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const concluido = await onboardingConcluido(contexto.tenantId)
  return (
    <VStack gap={6}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Heading level={1}>Hoje</Heading>
        <Button label="Novo pedido" href="/pedidos/novo" variant="primary" size="lg" />
      </HStack>
      {concluido ? null : (
        <Banner
          status="info"
          title="Falta pouco para o seu negócio ficar pronto"
          description="Termine a configuração inicial para liberar os próximos passos."
          collapsible={false}
          endContent={<Button label="Continuar configuração" href="/onboarding" variant="primary" size="sm" />}
        />
      )}
      <EmptyState
        title="Nada por aqui ainda"
        description="Quando você receber pedidos, o que precisa ser produzido e entregue hoje aparece nesta tela."
      />
    </VStack>
  )
}
