"use client"

import { AppShell } from "@astryxdesign/core/AppShell"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav"
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"

import { LogoDoNegocio } from "@/components/marca/logo-do-negocio"
import type { ContextoImpersonacao } from "@/lib/auth/contexto"
import { excluir, postar } from "@/lib/http/cliente"

import { COOKIE_MENU_RECOLHIDO, type SecaoDeNavegacao } from "./navegacao"
import { ICONES_DE_NAVEGACAO } from "./icones-de-navegacao"
import { NavegacaoInferior } from "./navegacao-inferior"

interface ShellDoAppProps {
  nomeDoNegocio: string
  logoUrl?: string | null
  usuario: { nome: string; email: string; superAdmin: boolean; emailVerificado: boolean }
  impersonacao?: ContextoImpersonacao | null
  navegacao: SecaoDeNavegacao[]
  /** Preferência salva do menu lateral (cookie); começa recolhido quando verdadeira. */
  menuRecolhido?: boolean
  children: ReactNode
}

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365
const formatadorHora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
})

function salvarPreferenciaDoMenu(recolhido: boolean) {
  document.cookie = `${COOKIE_MENU_RECOLHIDO}=${recolhido ? "1" : "0"}; path=/; max-age=${UM_ANO_EM_SEGUNDOS}; samesite=lax`
}

export function ShellDoApp({
  nomeDoNegocio,
  logoUrl,
  usuario,
  impersonacao,
  navegacao,
  menuRecolhido = false,
  children,
}: ShellDoAppProps) {
  const router = useRouter()
  const caminho = usePathname()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [reenviado, setReenviado] = useState(false)
  const [encerrandoSuporte, setEncerrandoSuporte] = useState(false)

  async function sair() {
    await postar("/api/auth/logout").catch(() => undefined)
    router.replace("/login")
    router.refresh()
  }

  async function reenviarVerificacao() {
    await postar("/api/auth/reenviar-verificacao").catch(() => undefined)
    setReenviado(true)
  }

  async function encerrarSuporte() {
    setEncerrandoSuporte(true)
    await excluir("/api/v1/admin/impersonacao").catch(() => undefined)
    router.replace("/admin")
    router.refresh()
  }

  const itensDoMenu = [
    { id: "conta", label: usuario.email, description: "Conta conectada", isDisabled: true },
    ...(usuario.superAdmin ? [{ id: "admin", label: "Backoffice da plataforma", onClick: () => router.push("/admin") }] : []),
    { type: "divider" as const },
    { id: "sair", label: "Sair", onClick: sair },
  ]

  const bannerAtivo = impersonacao ? (
    <Banner
      status="warning"
      title={`Modo suporte: acessando ${impersonacao.tenantNome}`}
      description={`Ator original: ${impersonacao.atorOriginalNome} · Motivo: ${impersonacao.motivo} · Expira às ${formatadorHora.format(new Date(impersonacao.expiraEm))}`}
      collapsible={false}
      endContent={
        <Button
          label={encerrandoSuporte ? "Encerrando..." : "Encerrar suporte"}
          variant="secondary"
          size="sm"
          isDisabled={encerrandoSuporte}
          onClick={encerrarSuporte}
        />
      }
    />
  ) : usuario.emailVerificado ? undefined : (
    <Banner
      status="warning"
      title={reenviado ? "Enviamos um novo e-mail de confirmação" : "Confirme seu e-mail"}
      description="Abra o link que enviamos para ativar todos os recursos da conta."
      collapsible={false}
      endContent={
        reenviado ? undefined : (
          <Button label="Reenviar e-mail" variant="secondary" size="sm" onClick={reenviarVerificacao} />
        )
      }
    />
  )

  return (
    <VStack className="pratio-marca-autenticada" gap={0}>
      <AppShell
        contentPadding={4}
        banner={bannerAtivo}
        topNav={
          <TopNav
            label="Principal"
            heading={
              <TopNavHeading
                logo={<LogoDoNegocio nome={nomeDoNegocio} logoUrl={logoUrl} tamanho="sm" />}
                superheading="Pratio"
                heading={nomeDoNegocio}
                headingHref="/hoje"
              />
            }
            endContent={
              <DropdownMenu
                button={{ label: usuario.nome, variant: "ghost" }}
                items={itensDoMenu}
                alignment="end"
                presentation="adaptive"
              />
            }
          />
        }
        sideNav={
          <SideNav
            aria-label="Navegação principal"
            collapsible={{
              defaultIsCollapsed: menuRecolhido,
              hasButton: true,
              onCollapsedChange: salvarPreferenciaDoMenu,
            }}
          >
            {navegacao.map((secao) => (
              <SideNavSection key={secao.titulo} title={secao.titulo}>
                {secao.itens.map((item) => (
                  <SideNavItem
                    key={item.href}
                    label={item.label}
                    href={item.href}
                    icon={ICONES_DE_NAVEGACAO[item.icone]}
                    isDisabled={item.emBreve}
                    isSelected={caminho === item.href || caminho.startsWith(`${item.href}/`)}
                  />
                ))}
              </SideNavSection>
            ))}
          </SideNav>
        }
      >
        <section className={celular ? "pratio-conteudo-com-nav" : undefined}>{children}</section>
        <NavegacaoInferior caminho={caminho} />
      </AppShell>
    </VStack>
  )
}
