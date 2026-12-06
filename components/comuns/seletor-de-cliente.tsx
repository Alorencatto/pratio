"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Typeahead, TypeaheadItem } from "@astryxdesign/core/Typeahead"
import { Text } from "@astryxdesign/core/Text"
import { useMemo, useState } from "react"

import { statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { consultar } from "@/lib/http/cliente"

export interface ClienteSelecionado {
  id: string
  nome: string
  telefone?: string
}

type ItemDoSeletor = {
  id: string
  nome: string
  label: string
  telefone?: string
  semCliente?: boolean
}

interface Props {
  label?: string
  description?: string
  value: ClienteSelecionado | null
  onChange: (cliente: ClienteSelecionado | null) => void
  /** Inclui a opção “Sem cliente” (filtro de genéricos). */
  permitirSemCliente?: boolean
  /** Valor especial do filtro “Sem cliente”. */
  semCliente?: boolean
  onSemCliente?: (ativo: boolean) => void
  erros?: ErroDeCampo[]
  campoErro?: string
  isOptional?: boolean
}

/** Busca cliente por nome/telefone; reutilizado em produto e filtros (#167). */
export function SeletorDeCliente({
  label = "Cliente",
  description,
  value,
  onChange,
  permitirSemCliente = false,
  semCliente = false,
  onSemCliente,
  erros = [],
  campoErro = "clienteId",
  isOptional = false,
}: Props) {
  const [aviso, setAviso] = useState("")

  const fonte = useMemo(() => {
    const opcaoSemCliente: ItemDoSeletor = {
      id: "__sem_cliente__",
      nome: "Sem cliente",
      label: "Sem cliente",
      semCliente: true,
    }
    return {
      bootstrap: async (): Promise<ItemDoSeletor[]> => {
        if (!permitirSemCliente) return []
        return [opcaoSemCliente]
      },
      async search(busca: string): Promise<ItemDoSeletor[]> {
        try {
          const query = new URLSearchParams({ limite: "20", ativo: "true" })
          if (busca.trim()) query.set("busca", busca.trim().slice(0, 80))
          const pagina = await consultar<{ itens: ClienteSelecionado[] }>(`/api/v1/clientes?${query}`)
          setAviso("")
          const itens: ItemDoSeletor[] = pagina.itens.map((c) => ({
            id: c.id,
            nome: c.nome,
            label: c.nome,
            telefone: c.telefone,
          }))
          if (permitirSemCliente && (!busca.trim() || "sem cliente".includes(busca.trim().toLowerCase()))) {
            return [opcaoSemCliente, ...itens]
          }
          return itens
        } catch {
          setAviso("Não foi possível buscar clientes. Tente de novo.")
          return []
        }
      },
    }
  }, [permitirSemCliente])

  const selecionado: ItemDoSeletor | null = semCliente
    ? { id: "__sem_cliente__", nome: "Sem cliente", label: "Sem cliente", semCliente: true }
    : value
      ? { ...value, label: value.nome }
      : null

  return (
    <>
      <Typeahead
        label={label}
        description={description}
        isOptional={isOptional}
        placeholder="Busque por nome ou telefone"
        searchSource={fonte}
        hasEntriesOnFocus={permitirSemCliente}
        value={selecionado}
        onChange={(item) => {
          if (!item) {
            onChange(null)
            onSemCliente?.(false)
            return
          }
          if (item.semCliente) {
            onChange(null)
            onSemCliente?.(true)
            return
          }
          onSemCliente?.(false)
          onChange({ id: item.id, nome: item.nome, telefone: item.telefone })
        }}
        status={statusDoCampo(erros, campoErro)}
        emptySearchText="Nenhum cliente encontrado."
        renderItem={(item) => (
          <TypeaheadItem item={item} description={item.semCliente ? "Só produtos genéricos" : item.telefone} />
        )}
      />
      {(value || semCliente) ? (
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text size="sm" color="secondary">
            {semCliente ? "Filtro: sem cliente (genéricos)" : `Selecionado: ${value!.nome}`}
          </Text>
          <Button
            label="Limpar"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null)
              onSemCliente?.(false)
            }}
          />
        </HStack>
      ) : null}
      {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
    </>
  )
}
