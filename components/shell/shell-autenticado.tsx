import type { ReactNode } from "react"
import { preinit } from "react-dom"

import { AvisoDeSuporte } from "@/components/plataforma/aviso-de-suporte"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { obterNegocio } from "@/lib/services/negocio"
import { onboardingConcluido } from "@/lib/services/onboarding"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

import { navegacaoDoTenant } from "./navegacao"
import { bannerDeEmailDispensado, menuLateralRecolhido } from "./preferencia-do-menu"
import { ShellDoApp } from "./shell-do-app"

/** Lê a sessão (dinâmico: precisa estar dentro de <Suspense>) e monta o shell do produtor. */
export async function ShellAutenticado({ children }: { children: ReactNode }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const [negocio, concluido, menuRecolhido, bannerEmailDispensado, pedidosNovos] = await Promise.all([
    obterNegocio(contexto.tenantId),
    onboardingConcluido(contexto.tenantId),
    menuLateralRecolhido(),
    bannerDeEmailDispensado(),
    ["DONO", "GERENTE", "ATENDENTE"].includes(contexto.papel)
      ? prismaDoTenant(contexto.tenantId).pedido.count({ where: { canal: "VITRINE", vistoNoPainel: false } })
      : 0,
  ])
  preinit("/api/v1/negocio/marca.css", { as: "style", precedence: "marca-tenant", fetchPriority: "high" })
  return (
    <ShellDoApp
      pedidosNovos={pedidosNovos}
      nomeDoNegocio={negocio?.nome ?? ""}
      logoUrl={negocio?.logoUrl}
      usuario={{
        nome: contexto.nome,
        email: contexto.email,
        superAdmin: contexto.superAdmin,
        emailVerificado: contexto.emailVerificado,
      }}
      navegacao={navegacaoDoTenant({ onboardingConcluido: concluido, papel: contexto.papel, estoqueAtivo: contexto.modulos.includes("ESTOQUE"), recorrenciasAtivas: contexto.modulos.includes("ASSINATURAS"), financeiroAtivo: contexto.modulos.includes("FINANCEIRO") })}
      menuRecolhido={menuRecolhido}
      bannerEmailDispensado={bannerEmailDispensado}
    >
      {contexto.suporte ? <AvisoDeSuporte negocio={negocio?.nome ?? "negócio do piloto"} /> : null}
      {children}
    </ShellDoApp>
  )
}
