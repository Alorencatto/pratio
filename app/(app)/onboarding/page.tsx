import { notFound } from "next/navigation"
import type { Metadata } from "next"

import { FormularioOnboarding } from "@/components/onboarding/formulario-onboarding"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Configuração inicial" }

/** RF-003: onboarding do negócio. Os dados vêm da sessão; o layout do app já mostra o shell. */
export default async function PaginaDeOnboarding() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const negocio = await obterConfiguracaoDoNegocio(contexto.tenantId)
  if (!negocio) notFound()
  return (
    <FormularioOnboarding
      jaConcluido={negocio.onboardingConcluido}
      inicial={{ nomeNegocio: negocio.nome, slug: negocio.slug, tipoOperacao: negocio.tipoOperacao }}
    />
  )
}
