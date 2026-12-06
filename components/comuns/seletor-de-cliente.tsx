"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { Typeahead, TypeaheadItem } from "@astryxdesign/core/Typeahead"
import { VStack } from "@astryxdesign/core/VStack"
import { useMemo, useState } from "react"

import { consultar } from "@/lib/http/cliente"

export interface ClienteSelecionado {
  id: string
  nome: string
  telefone?: string
}

/**
 * Busca de cliente por nome ou telefone (D2 A), reutilizada no produto e na lista.
 * `null` representa “sem cliente”, tanto no cadastro (produto genérico) quanto no filtro.
 */
export function SeletorDeCliente({
  label = "Cliente",
  value,
  onChange,
  descricao,
  placeholder = "Busque por nome ou telefone",
  isDisabled = false,
  permiteLimpar = true,
  rotuloLimpar = "Sem cliente",
}: {
  label?: string
  value: ClienteSelecionado | null
  onChange: (cliente: ClienteSelecionado | null) => void
  descricao?: string
  placeholder?: string
  isDisabled?: boolean
  permiteLimpar?: boolean
  rotuloLimpar?: string
}) {
  const [aviso, setAviso] = useState("")
  const fonte = useMemo(
    () => ({
      bootstrap: async () => [],
      async search(busca: string) {
        try {
          const query = new URLSearchParams({ limite: "20", ativo: "true" })
          if (busca.trim()) query.set("busca", busca.trim().slice(0, 80))
          const pagina = await consultar<{ itens: ClienteSelecionado[] }>(`/api/v1/clientes?${query}`)
          setAviso("")
          return pagina.itens.map((cliente) => ({ ...cliente, label: cliente.nome }))
        } catch {
          setAviso("Não foi possível buscar clientes. Tente de novo.")
          return []
        }
      },
    }),
    [],
  )

  if (value) {
    return (
      <VStack gap={1}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Text weight="semibold">Cliente: {value.nome}</Text>
          {permiteLimpar ? (
            <Button label={rotuloLimpar} variant="ghost" size="sm" isDisabled={isDisabled} onClick={() => onChange(null)} />
          ) : null}
        </HStack>
        {descricao ? <Text type="supporting">{descricao}</Text> : null}
        {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
      </VStack>
    )
  }

  return (
    <VStack gap={1}>
      <Typeahead
        label={label}
        placeholder={placeholder}
        searchSource={fonte}
        value={null}
        onChange={(cliente) => {
          if (cliente) onChange({ id: cliente.id, nome: cliente.nome, telefone: cliente.telefone })
        }}
        isDisabled={isDisabled}
        emptySearchText="Nenhum cliente encontrado."
        renderItem={(item) => <TypeaheadItem item={item} description={item.telefone} />}
      />
      {descricao ? <Text type="supporting">{descricao}</Text> : null}
      {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
    </VStack>
  )
}
