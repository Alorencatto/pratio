"use client"

import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"

export default function ErroDeRecorrencias({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      title="Não foi possível carregar as recorrências"
      description="Verifique a conexão e tente de novo. Se o problema continuar, atualize a página."
      actions={<Button label="Tentar de novo" variant="primary" onClick={reset} />}
    />
  )
}
