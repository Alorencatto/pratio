"use client"

import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import * as Sentry from "@sentry/nextjs"
import { useEffect } from "react"

export default function ErroDoApp({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <EmptyState
      title="Algo deu errado"
      description="Não conseguimos carregar esta tela. Seus dados estão salvos."
      actions={<Button label="Tentar de novo" variant="primary" size="lg" onClick={reset} />}
    />
  )
}
