import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import type { Metadata } from "next"

import { FormularioOnboarding } from "@/components/onboarding/formulario-onboarding"
import { Carregando } from "@/components/shell/carregando"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { progressoDeAtivacao } from "@/lib/services/onboarding"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Configuração inicial" }

/** RF-003: onboarding do negócio. Os dados vêm da sessão; o layout do app já mostra o shell. */
export default function PaginaDeOnboarding() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDoOnboarding />
    </Suspense>
  )
}

// Leitura da sessão e do banco fica dentro de <Suspense> (exigência do Cache Components):
// assim a página pode ser pré-renderizada sem `instant = false`, que travava a navegação no celular.
async function ConteudoDoOnboarding() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (contexto.papel !== "DONO") redirect("/hoje")
  const [negocio, progresso] = await Promise.all([
    obterConfiguracaoDoNegocio(contexto.tenantId),
    progressoDeAtivacao(contexto.tenantId),
  ])
  if (!negocio) notFound()
  return (
    <FormularioOnboarding
      jaConcluido={negocio.onboardingConcluido}
      progresso={progresso}
      inicial={{ nomeNegocio: negocio.nome, slug: negocio.slug, tipoOperacao: negocio.tipoOperacao }}
    />
  )
}
