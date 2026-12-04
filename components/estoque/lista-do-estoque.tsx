"use client"

import type { ReactNode } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

export function ListaDoEstoque<T extends { id: string }>({
  rota, inicial, revisao = 0, colunas, cartao, rotulo, vazio,
}: {
  rota: string
  inicial?: PaginaComCursor<T>
  revisao?: number
  colunas: TableColumn<T>[]
  cartao: (item: T) => ReactNode
  rotulo: string
  vazio: string
}) {
  const mobile = useMediaQuery("(max-width: 768px)", false)
  const lista = usePaginacaoPorCursor({
    inicial: (revisao === 0 ? inicial : undefined) ?? { itens: [], proximoCursor: null },
    filtrosChave: String(revisao),
    filtrosIniciais: inicial ? "0" : "",
    limite: LIMITE_PADRAO_LISTA,
    montarUrl: (cursor, limite) => {
      const query = new URLSearchParams({ limite: String(limite) })
      if (cursor) query.set("cursor", cursor)
      return `${rota}${rota.includes("?") ? "&" : "?"}${query}`
    },
  })
  const { recarregar } = lista

  return <VStack gap={3}>
    {lista.erro ? <Banner status="error" title={lista.erro} collapsible={false}
      endContent={<Button label="Tentar de novo" variant="secondary" onClick={recarregar} />} />
      : lista.carregando ? <Text color="secondary">Carregando…</Text>
        : !lista.itens.length ? <Text>{vazio}</Text>
          : mobile ? lista.itens.map(cartao)
            : <Table columns={colunas} data={lista.itens} idKey="id" emptyState={false} />}
    <PaginacaoDeLista paginaAtual={lista.paginaAtual} temAnterior={lista.temAnterior} temProxima={lista.temProxima}
      aoMudarPagina={lista.irParaPagina} desabilitada={lista.carregando} rotulo={rotulo} />
  </VStack>
}
