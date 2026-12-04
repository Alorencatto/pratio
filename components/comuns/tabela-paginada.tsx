"use client"

import { Pagination } from "@astryxdesign/core/Pagination"
import { Table, paginateData, type TableColumn } from "@astryxdesign/core/Table"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

const TAMANHO_PADRAO = 8

/** Tabela com fatiamento local e Pagination do Astryx (bloco PaginationWithTable). */
export function TabelaPaginada<T extends Record<string, unknown>>({
  data,
  columns,
  idKey,
  pageSize = TAMANHO_PADRAO,
  rotulo,
  density = "compact",
}: {
  data: T[]
  columns: TableColumn<T>[]
  idKey: keyof T & string
  pageSize?: number
  rotulo: string
  density?: "compact" | "balanced" | "spacious"
}) {
  const [pagina, setPagina] = useState(1)
  const totalPaginas = Math.max(1, Math.ceil(data.length / pageSize))
  const paginaAtual = Math.min(pagina, totalPaginas)

  return (
    <VStack gap={2}>
      <Table
        data={paginateData(data, paginaAtual, pageSize)}
        columns={columns}
        idKey={idKey}
        density={density}
        dividers="rows"
        emptyState={false}
      />
      {data.length > pageSize ? (
        <Pagination
          page={paginaAtual}
          onChange={setPagina}
          totalItems={data.length}
          pageSize={pageSize}
          variant="count"
          size="sm"
          label={rotulo}
        />
      ) : null}
    </VStack>
  )
}
