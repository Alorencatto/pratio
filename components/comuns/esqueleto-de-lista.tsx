import { Skeleton } from "@astryxdesign/core/Skeleton"
import { VStack } from "@astryxdesign/core/VStack"

/** Esqueleto de carregamento reutilizável para listas e páginas dinâmicas (seção 12). */
export function EsqueletoDeLista({ linhas = 5, titulo = true }: { linhas?: number; titulo?: boolean }) {
  return (
    <VStack gap={4} padding={4} aria-busy="true" aria-label="Carregando">
      {titulo ? <Skeleton width={160} height={32} radius={2} /> : null}
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} index={i} width="100%" height={72} radius={3} />
      ))}
    </VStack>
  )
}
