"use client"

// global-error substitui o layout raiz: precisa importar o CSS e os providers por conta própria.
import "./globals.css"

import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"
import { EmptyState } from "@astryxdesign/core/EmptyState"

import { Providers } from "@/providers"

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="pt-BR">
      <body>
        <Providers>
          <EmptyState
            title="Algo deu errado"
            description="Já fomos avisados. Recarregue a página e tente de novo."
            headingLevel={1}
          />
        </Providers>
      </body>
    </html>
  )
}
