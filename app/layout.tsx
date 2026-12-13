// Deve ser o primeiro import: declara a ordem das camadas CSS (seção 21.3).
import "./globals.css"

import type { Metadata } from "next"
import { Fraunces } from "next/font/google"

import { defaultThemeSlug } from "@/astryx-themes"
import { Providers } from "@/providers"

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" })

const iniciarTema = `try {
  var modo = localStorage.getItem("pratio:modo-tema");
  if (modo === "light" || modo === "dark") document.documentElement.dataset.theme = modo;
} catch {}`

export const metadata: Metadata = {
  title: { default: "Pratio", template: "%s · Pratio" },
  description: "Gestão para produtores independentes de alimentos.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  // O Theme só grava data-astryx-theme no <html> após hidratar; marcamos no SSR
  // para o body já nascer com os tokens (sem flash de fonte/fundo). Ver ADR do spike.
  return (
    <html lang="pt-BR" data-astryx-theme={defaultThemeSlug} className={fraunces.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: iniciarTema }} />
      </head>
      <body>
        {/* Skip link fica no AppShell autenticado; páginas públicas usam landmark main próprio. */}
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
