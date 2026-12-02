import type { Metadata } from "next"

import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioCadastro } from "@/components/auth/formulario-cadastro"

export const metadata: Metadata = { title: "Criar conta" }

export default function CadastroPage() {
  return (
    <CascaAuth titulo="Crie sua conta" subtitulo="14 dias com os recursos Pro; depois, escolha o Essencial por R$ 39,90/mês ou continue no Grátis">
      <Suspense>
        <FormularioCadastro />
      </Suspense>
    </CascaAuth>
  )
}
