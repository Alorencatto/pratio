import type { ReactNode } from "react"

import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

import { NAVEGACAO_DO_TENANT } from "./navegacao"
import { ShellDoApp } from "./shell-do-app"

/** Lê a sessão (dinâmico: precisa estar dentro de <Suspense>) e monta o shell do produtor. */
export async function ShellAutenticado({ children }: { children: ReactNode }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const negocio = await obterNegocio(contexto.tenantId)
  return (
    <ShellDoApp
      nomeDoNegocio={negocio?.nome ?? ""}
      usuario={{
        nome: contexto.nome,
        email: contexto.email,
        superAdmin: contexto.superAdmin,
        emailVerificado: contexto.emailVerificado,
      }}
      navegacao={NAVEGACAO_DO_TENANT}
    >
      {children}
    </ShellDoApp>
  )
}
