"use client"

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react"
import Link from "next/link"
import { InternationalizationProvider } from "@astryxdesign/core/i18n"
import { LinkProvider } from "@astryxdesign/core/Link"
import ptBR from "@astryxdesign/core/locales/pt-BR.generated.js"
import { Theme } from "@astryxdesign/core/theme"
import { LayerProvider } from "@astryxdesign/core/Layer"

import { defaultThemeSlug, themes } from "./astryx-themes"

export type ModoTema = "light" | "dark"

const CHAVE_MODO_TEMA = "pratio:modo-tema"

interface ModoTemaContexto {
  modo: ModoTema
  alternarModo: () => void
}

const ModoTemaContext = createContext<ModoTemaContexto>({
  modo: "light",
  alternarModo: () => {},
})

export function useModoTema(): ModoTemaContexto {
  return useContext(ModoTemaContext)
}

const EVENTO_MODO_TEMA = "pratio:modo-tema-mudou"

function lerModoInicial(): ModoTema {
  if (typeof window === "undefined") return "light"
  const salvo = window.localStorage.getItem(CHAVE_MODO_TEMA)
  if (salvo === "light" || salvo === "dark") return salvo
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function inscreverModoTema(callback: () => void): () => void {
  window.addEventListener(EVENTO_MODO_TEMA, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENTO_MODO_TEMA, callback)
    window.removeEventListener("storage", callback)
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const modo = useSyncExternalStore(inscreverModoTema, lerModoInicial, (): ModoTema => "light")

  const alternarModo = useCallback(() => {
    const proximo: ModoTema = lerModoInicial() === "light" ? "dark" : "light"
    window.localStorage.setItem(CHAVE_MODO_TEMA, proximo)
    window.dispatchEvent(new Event(EVENTO_MODO_TEMA))
  }, [])

  return (
    <ModoTemaContext.Provider value={{ modo, alternarModo }}>
      <Theme theme={themes[defaultThemeSlug]} mode={modo}>
        <InternationalizationProvider locale="pt-BR" messages={{ "pt-BR": ptBR }}>
          <LinkProvider component={Link}>
            <LayerProvider>{children}</LayerProvider>
          </LinkProvider>
        </InternationalizationProvider>
      </Theme>
    </ModoTemaContext.Provider>
  )
}
