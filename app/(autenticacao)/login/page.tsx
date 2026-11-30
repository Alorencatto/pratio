import type { Metadata } from "next"
import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioLogin } from "@/components/auth/formulario-login"

export const metadata: Metadata = { title: "Entrar" }

export default function LoginPage() {
  return (
    <CascaAuth titulo="Entrar no Pratio" subtitulo="Acesse o painel do seu negócio">
      <Suspense>
        <FormularioLogin />
      </Suspense>
    </CascaAuth>
  )
}
