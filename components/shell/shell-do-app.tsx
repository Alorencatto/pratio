"use client"

import { AppShell } from "@astryxdesign/core/AppShell"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu"
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav"
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav"
import { useRouter, usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"

import { postar } from "@/lib/http/cliente"

import type { SecaoDeNavegacao } from "./navegacao"

interface ShellDoAppProps {
  nomeDoNegocio: string
  usuario: { nome: string; email: string; superAdmin: boolean; emailVerificado: boolean }
  navegacao: SecaoDeNavegacao[]
  children: ReactNode
}

export function ShellDoApp({ nomeDoNegocio, usuario, navegacao, children }: ShellDoAppProps) {
  const router = useRouter()
  const caminho = usePathname()
  const [reenviado, setReenviado] = useState(false)

  async function sair() {
    await postar("/api/auth/logout").catch(() => undefined)
    router.replace("/login")
    router.refresh()
  }

  async function reenviarVerificacao() {
    await postar("/api/auth/reenviar-verificacao").catch(() => undefined)
    setReenviado(true)
  }

  const itensDoMenu = [
    { id: "conta", label: usuario.email, description: "Conta conectada", isDisabled: true },
    ...(usuario.superAdmin ? [{ id: "admin", label: "Backoffice da plataforma", onClick: () => router.push("/admin") }] : []),
    { type: "divider" as const },
    { id: "sair", label: "Sair", onClick: sair },
  ]

  return (
    <AppShell
      contentPadding={4}
      banner={
        usuario.emailVerificado ? undefined : (
          <Banner
            status="warning"
            title={reenviado ? "Enviamos um novo e-mail de confirmação" : "Confirme seu e-mail"}
            description="Abra o link que enviamos para ativar todos os recursos da conta."
            collapsible={false}
            endContent={reenviado ? undefined : <Button label="Reenviar e-mail" variant="secondary" size="sm" onClick={reenviarVerificacao} />}
          />
        )
      }
      topNav={
        <TopNav
          label="Principal"
          heading={<TopNavHeading heading="Pratio" subheading={nomeDoNegocio} headingHref="/hoje" />}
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
        <SideNav aria-label="Navegação principal">
          {navegacao.map((secao) => (
            <SideNavSection key={secao.titulo} title={secao.titulo}>
              {secao.itens.map((item) => (
                <SideNavItem
                  key={item.href}
                  label={item.label}
                  href={item.href}
                  isDisabled={item.emBreve}
                  isSelected={caminho === item.href || caminho.startsWith(`${item.href}/`)}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      {children}
    </AppShell>
  )
}
