import type { Metadata } from "next"

import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioCadastro } from "@/components/auth/formulario-cadastro"

export const metadata: Metadata = { title: "Criar conta" }

export default function CadastroPage() {
  return (
    <CascaAuth titulo="Crie sua conta" subtitulo="Comece a organizar seus pedidos e seus preços">
      <Suspense>
        <FormularioCadastro />
      </Suspense>
    </CascaAuth>
  )
}
