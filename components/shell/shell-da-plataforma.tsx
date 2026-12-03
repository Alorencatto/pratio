import type { ReactNode } from "react"

import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

import { NAVEGACAO_DA_PLATAFORMA } from "./navegacao"
import { bannerDeEmailDispensado, menuLateralRecolhido } from "./preferencia-do-menu"
import { ShellDoApp } from "./shell-do-app"

export async function ShellDaPlataforma({ children }: { children: ReactNode }) {
  const [contexto, menuRecolhido, bannerEmailDispensado] = await Promise.all([
    exigirSuperAdminNaPagina(),
    menuLateralRecolhido(),
    bannerDeEmailDispensado(),
  ])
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
      menuRecolhido={menuRecolhido}
      bannerEmailDispensado={bannerEmailDispensado}
    >
      {children}
    </ShellDoApp>
  )
}
