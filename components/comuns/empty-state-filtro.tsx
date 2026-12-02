"use client"

import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"

interface EmptyStateFiltroProps {
  termo: string
  onLimpar: () => void
}

/**
 * Empty state para busca/filtro sem resultados (Fase 1.4).
 * Mantém contexto e oferece limpar filtros.
 */
export function EmptyStateFiltro({ termo, onLimpar }: EmptyStateFiltroProps) {
  return (
    <EmptyState
      title="Nenhum resultado encontrado"
      description={`Não encontramos "${termo}". Tente outro termo ou limpe os filtros.`}
      actions={<Button label="Limpar filtros" variant="secondary" size="lg" onClick={onLimpar} />}
    />
  )
}
