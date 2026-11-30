import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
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
            description="O endereço pode ter mudado ou o cardápio não está mais publicado."
            actions={<Button label="Voltar para o início" href="/" variant="primary" size="lg" />}
          />
        </LayoutContent>
      }
    />
  )
}
