import type { Metadata } from "next"
import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioRedefinirSenha } from "@/components/auth/formulario-redefinir-senha"

export const metadata: Metadata = { title: "Nova senha" }

export default function RedefinirSenhaPage() {
  return (
    <CascaAuth titulo="Criar nova senha">
      <Suspense>
        <FormularioRedefinirSenha />
      </Suspense>
    </CascaAuth>
  )
}
