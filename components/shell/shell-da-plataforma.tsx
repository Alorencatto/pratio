import type { ReactNode } from "react"

import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

import { NAVEGACAO_DA_PLATAFORMA } from "./navegacao"
import { ShellDoApp } from "./shell-do-app"

export async function ShellDaPlataforma({ children }: { children: ReactNode }) {
  const contexto = await exigirSuperAdminNaPagina()
  return (
    <ShellDoApp
      nomeDoNegocio="Plataforma"
      usuario={{
        nome: contexto.nome,
        email: contexto.email,
        superAdmin: true,
        emailVerificado: contexto.emailVerificado,
      }}
      navegacao={NAVEGACAO_DA_PLATAFORMA}
    >
      {children}
    </ShellDoApp>
  )
}
