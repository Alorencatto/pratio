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
        {/* eslint-disable-next-line react/forbid-elements -- Skip link precisa de <a> nativo para funcionar antes da hidratação do React */}
        <a href="#main-content" className="pratio-skip-link">
          Pular para o conteúdo
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
