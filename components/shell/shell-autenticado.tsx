import type { ReactNode } from "react"

import { obterNegocio } from "@/lib/services/negocio"
import { onboardingConcluido } from "@/lib/services/onboarding"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

import { navegacaoDoTenant } from "./navegacao"
import { menuLateralRecolhido } from "./preferencia-do-menu"
import { ShellDoApp } from "./shell-do-app"

/** Lê a sessão (dinâmico: precisa estar dentro de <Suspense>) e monta o shell do produtor. */
export async function ShellAutenticado({ children }: { children: ReactNode }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const [negocio, concluido, menuRecolhido] = await Promise.all([
    obterNegocio(contexto.tenantId),
    onboardingConcluido(contexto.tenantId),
    menuLateralRecolhido(),
  ])
  return (
    <ShellDoApp
      nomeDoNegocio={negocio?.nome ?? ""}
      usuario={{
        nome: contexto.nome,
        email: contexto.email,
        superAdmin: contexto.superAdmin,
        emailVerificado: contexto.emailVerificado,
      }}
      navegacao={navegacaoDoTenant({ onboardingConcluido: concluido })}
      menuRecolhido={menuRecolhido}
    >
      {children}
    </ShellDoApp>
  )
}
