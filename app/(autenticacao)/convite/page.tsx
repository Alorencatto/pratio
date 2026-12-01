import type { Metadata } from "next"
import { Suspense } from "react"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioAceitarConvite } from "@/components/auth/formulario-aceitar-convite"

export const metadata: Metadata = { title: "Aceitar convite" }

export default function ConvitePage() {
  return (
    <CascaAuth
      titulo="Convite para o piloto do Pratio"
      subtitulo="Defina seu nome e senha para acessar seu painel em cortesia"
    >
      <Suspense>
        <FormularioAceitarConvite />
      </Suspense>
    </CascaAuth>
  )
}
