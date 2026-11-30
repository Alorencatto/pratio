import type { Metadata } from "next"
import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { ConfirmacaoDeEmail } from "@/components/auth/confirmacao-de-email"

export const metadata: Metadata = { title: "Confirmar e-mail" }

export default function VerificarEmailPage() {
  return (
    <CascaAuth titulo="Confirmação de e-mail">
      <Suspense>
        <ConfirmacaoDeEmail />
      </Suspense>
    </CascaAuth>
  )
}
