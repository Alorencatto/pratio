"use client"

import { usePathname, useSearchParams } from "next/navigation"

/** Mantém a consulta da lista no histórico para recarga e voltar/avançar. */
export function useFiltrosDaUrl() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function alterar(chave: string, valor: string | null) {
    const parametros = new URLSearchParams(searchParams.toString())
    if (valor && !(chave === "ativo" && valor === "true")) parametros.set(chave, valor)
    else parametros.delete(chave)
    window.history.pushState(null, "", `${pathname}${parametros.size ? `?${parametros}` : ""}`)
  }

  function limpar(chaves: string[]) {
    const parametros = new URLSearchParams(searchParams.toString())
    for (const chave of chaves) parametros.delete(chave)
    window.history.pushState(null, "", `${pathname}${parametros.size ? `?${parametros}` : ""}`)
  }

  function definir(valores: Record<string, string | null>) {
    const parametros = new URLSearchParams(searchParams.toString())
    for (const [chave, valor] of Object.entries(valores)) {
      if (valor && !(chave === "ativo" && valor === "true")) parametros.set(chave, valor)
      else parametros.delete(chave)
    }
    window.history.pushState(null, "", `${pathname}${parametros.size ? `?${parametros}` : ""}`)
  }

  return { busca: searchParams.get("busca") ?? "", ativo: searchParams.get("ativo") ?? "true", obter: (chave: string) => searchParams.get(chave), alterar, limpar, definir }
}
