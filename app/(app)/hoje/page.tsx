import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Hoje" }
// O layout do app lê a sessão e pode redirecionar (sem tenant -> /admin). Sem tempo de cache, a
// validação de navegação instantânea não conclui; o bloqueio no servidor é o esperado aqui.
export const instant = false

export default function HojePage() {
  return (
    <VStack gap={6}>
      <Heading level={1}>Hoje</Heading>
      <EmptyState
        title="Nada por aqui ainda"
        description="Quando você receber pedidos, o que precisa ser produzido e entregue hoje aparece nesta tela."
      />
    </VStack>
  )
}
