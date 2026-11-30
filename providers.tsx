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
