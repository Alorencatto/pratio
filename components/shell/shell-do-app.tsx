"use client"

import { AppShell } from "@astryxdesign/core/AppShell"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu"
import { HStack } from "@astryxdesign/core/HStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav"
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter, usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

import { postar } from "@/lib/http/cliente"
import { LogoDoNegocio } from "@/components/marca/logo-do-negocio"
import { useModoTema } from "@/providers"

import { COOKIE_BANNER_EMAIL_DISPENSADO, COOKIE_MENU_RECOLHIDO, type SecaoDeNavegacao } from "./navegacao"
import { ICONES_DE_NAVEGACAO } from "./icones-de-navegacao"
import { NavegacaoInferior } from "./navegacao-inferior"
import { BuscaGlobal } from "./busca-global"

interface ShellDoAppProps {
  nomeDoNegocio: string
  logoUrl?: string | null
  usuario: { nome: string; email: string; superAdmin: boolean; emailVerificado: boolean }
  navegacao: SecaoDeNavegacao[]
  /** Preferência salva do menu lateral (cookie); começa recolhido quando verdadeira. */
  menuRecolhido?: boolean
  /** Cookie lido no servidor: o banner de e-mail já foi dispensado. */
  bannerEmailDispensado?: boolean
  children: ReactNode
}

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365

function salvarPreferenciaDoMenu(recolhido: boolean) {
  document.cookie = `${COOKIE_MENU_RECOLHIDO}=${recolhido ? "1" : "0"}; path=/; max-age=${UM_ANO_EM_SEGUNDOS}; samesite=lax`
}

const SETE_DIAS_EM_SEGUNDOS = 60 * 60 * 24 * 7

export function ShellDoApp({
  nomeDoNegocio,
  logoUrl,
  usuario,
  navegacao,
  menuRecolhido = false,
  bannerEmailDispensado = false,
  children,
}: ShellDoAppProps) {
  const router = useRouter()
  const caminho = usePathname()
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [reenviado, setReenviado] = useState(false)
  const [bannerDispensado, setBannerDispensado] = useState(bannerEmailDispensado)

  const atualizavel = caminho === "/hoje" || caminho === "/pedidos"

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "visible") router.refresh()
    }
    const intervalo = window.setInterval(atualizar, 60_000)
    const detalhe = /^\/pedidos\/[^/]+$/.test(caminho) && caminho !== "/pedidos/novo"
    const leitura = detalhe ? window.setTimeout(atualizar, 1500) : undefined
    return () => {
      window.clearInterval(intervalo)
      window.clearTimeout(leitura)
    }
  }, [caminho, router])

  async function sair() {
    await postar("/api/auth/logout").catch(() => undefined)
    router.replace("/login")
    router.refresh()
  }

  async function reenviarVerificacao() {
    await postar("/api/auth/reenviar-verificacao").catch(() => undefined)
    setReenviado(true)
  }

  function dispensarBanner() {
    document.cookie = `${COOKIE_BANNER_EMAIL_DISPENSADO}=1; path=/; max-age=${SETE_DIAS_EM_SEGUNDOS}; samesite=lax`
    setBannerDispensado(true)
  }

  const { modo, alternarModo } = useModoTema()

  const itensDoMenu = [
    { id: "conta", label: usuario.email, description: "Conta conectada", isDisabled: true },
    {
      id: "tema",
      label: modo === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro",
      onClick: alternarModo,
    },
    ...(usuario.superAdmin ? [{ id: "admin", label: "Backoffice da plataforma", onClick: () => router.push("/admin") }] : []),
    { type: "divider" as const },
    { id: "sair", label: "Sair", onClick: sair },
  ]

  const todosOsHrefs = navegacao.flatMap((secao) => secao.itens.map((item) => item.href))
  const hrefSelecionado = todosOsHrefs
    .filter((href) => caminho === href || caminho.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0]

  return (
    <VStack className="pratio-marca-autenticada" gap={0}>
      <AppShell
      contentPadding={4}
      banner={
        usuario.emailVerificado || bannerDispensado ? undefined : (
          <Banner
            status="warning"
            title={reenviado ? "Enviamos um novo e-mail de confirmação" : "Confirme seu e-mail"}
            description="Abra o link que enviamos para ativar todos os recursos da conta."
            isDismissable={true}
            onDismiss={dispensarBanner}
            dismissLabel="Dispensar aviso"
            endContent={reenviado ? undefined : <Button label="Reenviar" variant="secondary" size={celular ? "md" : "sm"} onClick={reenviarVerificacao} />}
          />
        )
      }
      topNav={
        <TopNav
          label="Principal"
          heading={<TopNavHeading logo={<LogoDoNegocio nome={nomeDoNegocio} logoUrl={logoUrl} tamanho="sm" />} superheading="Pratio" heading={nomeDoNegocio} headingHref="/hoje" />}
          centerContent={celular ? undefined : <BuscaGlobal celular={false} />}
          endContent={
            <HStack gap={2} vAlign="center">
              {celular ? <BuscaGlobal celular /> : null}
              <DropdownMenu
                button={{ label: usuario.nome, variant: "ghost" }}
                items={itensDoMenu}
                alignment="end"
                presentation="adaptive"
              />
            </HStack>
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
                  isSelected={item.href === hrefSelecionado}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
      >
      <VStack gap={3} className={celular ? "pratio-conteudo-com-nav" : undefined}>
        {celular && atualizavel ? (
          <HStack hAlign="end">
            <Button label="Atualizar" variant="ghost" size="sm" onClick={() => router.refresh()} />
          </HStack>
        ) : null}
        {children}
      </VStack>
      <NavegacaoInferior caminho={caminho} />
      </AppShell>
    </VStack>
  )
}
