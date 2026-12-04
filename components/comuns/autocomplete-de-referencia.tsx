"use client"

import { Typeahead } from "@astryxdesign/core/Typeahead"
import type { ComponentProps } from "react"

type Opcao = { value: string; label: string }
const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR")

export function AutocompleteDeReferencia({ label, options, value, onChange, status, emptySearchText, isDisabled }: {
  label: string
  options: Opcao[]
  value: string
  onChange: (id: string | null) => void
  status?: ComponentProps<typeof Typeahead>["status"]
  emptySearchText?: string
  isDisabled?: boolean
}) {
  const itens = options.filter((opcao) => opcao.value).map((opcao) => ({ id: opcao.value, label: opcao.label }))
  return <Typeahead
    label={label}
    value={itens.find((item) => item.id === value) ?? null}
    onChange={(item) => onChange(item?.id ?? null)}
    searchSource={{
      bootstrap: async () => itens,
      search: async (busca) => itens.filter((item) => normalizar(item.label).includes(normalizar(busca.trim()))),
    }}
    hasEntriesOnFocus
    placeholder="Buscar pelo nome"
    emptySearchText={emptySearchText ?? "Nenhum resultado encontrado."}
    status={status}
    isDisabled={isDisabled}
  />
}
