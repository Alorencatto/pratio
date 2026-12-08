import { Grid } from "@astryxdesign/core/Grid"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Skeleton } from "@astryxdesign/core/Skeleton"
import { VStack } from "@astryxdesign/core/VStack"

/** Esqueleto de carregamento para páginas de detalhe e edição (pedido, insumo, cardápio). */
export function EsqueletoDeDetalhe() {
  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <Skeleton width={220} height={32} radius={2} />
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={4} aria-busy="true" aria-label="Carregando detalhes">
            <Grid columns={{ minWidth: 220 }} gap={3}>
              <Skeleton index={0} width="100%" height={96} radius={3} />
              <Skeleton index={1} width="100%" height={96} radius={3} />
            </Grid>
            <Skeleton index={2} width="100%" height={180} radius={3} />
            <Skeleton index={3} width="100%" height={120} radius={3} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
