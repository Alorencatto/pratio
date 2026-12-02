"use client"

import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import type { ReactNode } from "react"

interface EmptyStatePrimeiroUsoProps {
  titulo: string
  descricao: string
  acaoPrincipal?: {
    label: string
    href: string
  }
}

/**
 * Empty state para primeiro uso (Fase 1.4).
 * Diferente de lista filtrada vazia - este explica o que é e como começar.
 */
export function EmptyStatePrimeiroUso({ titulo, descricao, acaoPrincipal }: EmptyStatePrimeiroUsoProps) {
  const acao: ReactNode = acaoPrincipal ? (
    <Button label={acaoPrincipal.label} variant="primary" size="lg" href={acaoPrincipal.href} />
  ) : undefined

  return <EmptyState title={titulo} description={descricao} actions={acao} />
}
