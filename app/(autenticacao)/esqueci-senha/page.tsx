import type { Metadata } from "next"

import { CascaAuth } from "@/components/auth/casca-auth"
import { FormularioEsqueciSenha } from "@/components/auth/formulario-esqueci-senha"

export const metadata: Metadata = { title: "Recuperar senha" }

export default function EsqueciSenhaPage() {
  return (
    <CascaAuth titulo="Recuperar senha" subtitulo="Informe o e-mail da conta e enviaremos um link">
      <FormularioEsqueciSenha />
    </CascaAuth>
  )
}
