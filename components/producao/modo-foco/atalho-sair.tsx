"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export function AtalhoSair({ href }: { href: string }) {
  const router = useRouter()

  useEffect(() => {
    function aoTecla(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return
      evento.preventDefault()
      router.push(href)
    }
    window.addEventListener("keydown", aoTecla)
    return () => window.removeEventListener("keydown", aoTecla)
  }, [href, router])

  return null
}
