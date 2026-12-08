import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent } from "@astryxdesign/core/Layout"

export default function NaoEncontrado() {
  return (
    <Layout
      contentWidth={640}
      content={
        <LayoutContent role="main">
          <EmptyState
            title="Página não encontrada"
            headingLevel={1}
            description="O endereço acessado não existe ou foi movido."
            actions={
              <HStack gap={2} wrap="wrap" hAlign="center">
                <Button label="Ir para Hoje" href="/hoje" variant="primary" size="lg" />
                <Button label="Ver pedidos" href="/pedidos" variant="secondary" size="lg" />
                <Button label="Início" href="/" variant="ghost" size="lg" />
              </HStack>
            }
          />
        </LayoutContent>
      }
    />
  )
}
