"use client"

import { Typeahead, TypeaheadItem, type SearchSource, type SearchableItem } from "@astryxdesign/core/Typeahead"
import { useMemo } from "react"

import { consultar } from "@/lib/http/cliente"
import type { UnidadeMedida } from "@/lib/generated/prisma/enums"

export interface ItemDeEstoque {
  id: string
  nome: string
  unidadeBase: UnidadeMedida
  saldo: string
  minimo: string
  abaixoDoMinimo: boolean
  controlado?: boolean
}

interface OpcaoDeItem extends SearchableItem {
  nome: string
  unidadeBase: UnidadeMedida
  saldo: string
  minimo: string
  abaixoDoMinimo: boolean
  controlado?: boolean
}

const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })

function paraOpcao(item: ItemDeEstoque): OpcaoDeItem {
  return { ...item, label: item.nome }
}

function situacaoDoItem(item: ItemDeEstoque) {
  if (item.controlado === false) return "sem controle"
  return item.abaixoDoMinimo ? "abaixo do mínimo" : "em estoque"
}

/** Autocomplete do estoque: busca no servidor para não depender da página carregada. */
export function SeletorDeItemDeEstoque({
  tipo,
  selecionado,
  aoSelecionar,
}: {
  tipo: "INSUMOS" | "PRODUTOS"
  selecionado: ItemDeEstoque | null
  aoSelecionar: (item: ItemDeEstoque | null) => void
}) {
  const produto = tipo === "PRODUTOS"
  const rota = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"

  const fonte = useMemo<SearchSource<OpcaoDeItem>>(() => {
    async function buscar(texto: string) {
      const query = new URLSearchParams()
      const termo = texto.trim().slice(0, 80)
      if (termo) query.set("busca", termo)
      const sufixo = query.toString()
      const pagina = await consultar<{ itens: ItemDeEstoque[] }>(`${rota}${sufixo ? `?${sufixo}` : ""}`)
      return pagina.itens.map(paraOpcao)
    }
    return {
      search: (texto) => buscar(texto),
      bootstrap: () => buscar(""),
    }
  }, [rota])

  return (
    <Typeahead
      label={produto ? "Produto pronto" : "Insumo"}
      placeholder={produto ? "Busque pelo nome do produto" : "Busque pelo nome do insumo"}
      description="Digite parte do nome para localizar o item ativo."
      searchSource={fonte}
      value={selecionado ? paraOpcao(selecionado) : null}
      onChange={aoSelecionar}
      hasEntriesOnFocus
      debounceMs={250}
      startIcon="search"
      emptySearchText={produto ? "Nenhum produto ativo com esse nome." : "Nenhum insumo ativo com esse nome."}
      renderItem={(item) => (
        <TypeaheadItem
          item={item}
          description={`${formatar(item.saldo)} ${item.unidadeBase.toLowerCase()} · ${situacaoDoItem(item)}`}
        />
      )}
    />
  )
}
