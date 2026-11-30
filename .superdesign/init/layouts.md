# layouts.md

Projeto: Pratio (Next.js 16 App Router, React 19, TypeScript). UI: Astryx Design System 0.7.17 (`@astryxdesign/core`, tema `@astryxdesign/theme-neutral`), importado sempre por caminho (`@astryxdesign/core/Button`). CSS: Tailwind 4 apenas como ponte de camadas; sem shadcn/Radix/Sonner; sem `<div>/<button>/<a>` crus (ESLint). Idioma da UI: pt-BR.

A vitrine pública `app/(vitrine)/[slug]` não tem layout próprio: cada página renderiza um `<main>` dentro do layout raiz, sem shell, sem logo e sem margens laterais.

## `app/layout.tsx`
Layout raiz: html lang pt-BR, tema SSR, Providers.

### `app/layout.tsx`

```tsx
// Deve ser o primeiro import: declara a ordem das camadas CSS (seção 21.3).
import "./globals.css"

import type { Metadata } from "next"

import { defaultThemeSlug } from "@/astryx-themes"
import { Providers } from "@/providers"

export const metadata: Metadata = {
  title: { default: "Pratio", template: "%s · Pratio" },
  description: "Gestão para produtores independentes de alimentos.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  // O Theme só grava data-astryx-theme no <html> após hidratar; marcamos no SSR
  // para o body já nascer com os tokens (sem flash de fonte/fundo). Ver ADR do spike.
  return (
    <html lang="pt-BR" data-astryx-theme={defaultThemeSlug}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

## `providers.tsx`
Theme (neutral, mode system), i18n pt-BR, LinkProvider (next/link), LayerProvider.

### `providers.tsx`

```tsx
"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { InternationalizationProvider } from "@astryxdesign/core/i18n"
import { LinkProvider } from "@astryxdesign/core/Link"
import ptBR from "@astryxdesign/core/locales/pt-BR.generated.js"
import { Theme } from "@astryxdesign/core/theme"
import { LayerProvider } from "@astryxdesign/core/Layer"

import { defaultThemeSlug, themes } from "./astryx-themes"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="system">
      <InternationalizationProvider locale="pt-BR" messages={{ "pt-BR": ptBR }}>
        <LinkProvider component={Link}>
          <LayerProvider>{children}</LayerProvider>
        </LinkProvider>
      </InternationalizationProvider>
    </Theme>
  )
}
```

## `app/(app)/layout.tsx`
Área do produtor: Suspense com Carregando e ShellAutenticado.

### `app/(app)/layout.tsx`

```tsx
import { Suspense, type ReactNode } from "react"

import { Carregando } from "@/components/shell/carregando"
import { ShellAutenticado } from "@/components/shell/shell-autenticado"

export default function LayoutDoApp({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ShellAutenticado>{children}</ShellAutenticado>
    </Suspense>
  )
}
```

## `components/shell/shell-autenticado.tsx`
Lê sessão e tenant no servidor e monta ShellDoApp.

### `components/shell/shell-autenticado.tsx`

```tsx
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
```

## `components/shell/shell-do-app.tsx`
AppShell do Astryx: banner de e-mail, TopNav com nome do negócio e menu do usuário, SideNav (no celular vira gaveta pelo botão Abrir navegação).

### `components/shell/shell-do-app.tsx`

```tsx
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
```

## `components/shell/navegacao.ts`
Itens de navegação do produtor e da plataforma.

### `components/shell/navegacao.ts`

```ts
export interface ItemDeNavegacao {
  label: string
  href: string
  /** Rotas das próximas fatias aparecem desabilitadas até existirem. */
  emBreve?: boolean
}

export interface SecaoDeNavegacao {
  titulo: string
  itens: ItemDeNavegacao[]
}

/** Navegação do produtor (seção 21.6). Cada item vira clicável quando a fatia correspondente entra. */
export const NAVEGACAO_DO_TENANT: SecaoDeNavegacao[] = [
  { titulo: "Operação", itens: [
    { label: "Hoje", href: "/hoje" },
    { label: "Pedidos", href: "/pedidos" },
    { label: "Cardápios", href: "/cardapios" },
  ] },
  { titulo: "Catálogo", itens: [
    { label: "Produtos", href: "/produtos" },
    { label: "Receitas", href: "/receitas" },
    { label: "Insumos", href: "/insumos" },
  ] },
  { titulo: "Negócio", itens: [
    { label: "Clientes", href: "/clientes", emBreve: true },
    { label: "Configuração inicial", href: "/onboarding" },
    { label: "Configurações", href: "/configuracoes" },
  ] },
]

export const NAVEGACAO_DA_PLATAFORMA: SecaoDeNavegacao[] = [
  { titulo: "Plataforma", itens: [{ label: "Negócios", href: "/admin" }] },
]
```

## `components/auth/casca-auth.tsx`
Casca centralizada das telas de login/cadastro.

### `components/auth/casca-auth.tsx`

```tsx
import { Card } from "@astryxdesign/core/Card"
import { Center } from "@astryxdesign/core/Center"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

interface CascaAuthProps {
  titulo: string
  subtitulo?: string
  children: ReactNode
  rodape?: ReactNode
}

/** Moldura das telas públicas de autenticação (template `login-card`, seção 21.6). */
export function CascaAuth({ titulo, subtitulo, children, rodape }: CascaAuthProps) {
  return (
    <Center role="main" axis="both" padding={6} minHeight="100dvh">
      <VStack gap={4} hAlign="center" width="100%" maxWidth={440}>
        <Text type="large" weight="bold">
          Pratio
        </Text>
        <Card padding={8} width="100%">
          <VStack gap={6} hAlign="stretch">
            <VStack gap={1} hAlign="center">
              <Heading level={2} accessibilityLevel={1}>
                {titulo}
              </Heading>
              {subtitulo ? (
                <Text color="secondary" size="sm" justify="center">
                  {subtitulo}
                </Text>
              ) : null}
            </VStack>
            {children}
          </VStack>
        </Card>
        {rodape}
      </VStack>
    </Center>
  )
}
```

## `components/shell/shell-da-plataforma.tsx`
Shell do backoffice interno.

### `components/shell/shell-da-plataforma.tsx`

```tsx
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
```

## `app/(plataforma)/admin/layout.tsx`
Layout do backoffice.

### `app/(plataforma)/admin/layout.tsx`

```tsx
import { Suspense, type ReactNode } from "react"

import { Carregando } from "@/components/shell/carregando"
import { ShellDaPlataforma } from "@/components/shell/shell-da-plataforma"

export default function LayoutDaPlataforma({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ShellDaPlataforma>{children}</ShellDaPlataforma>
    </Suspense>
  )
}
```

