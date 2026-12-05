import { HStack } from "@astryxdesign/core/HStack"
import { Pagination } from "@astryxdesign/core/Pagination"
import { Text } from "@astryxdesign/core/Text"

type Props = {
  paginaAtual: number
  temAnterior: boolean
  temProxima: boolean
  aoMudarPagina: (pagina: number) => void
  desabilitada?: boolean
  rotulo: string
  /** Total filtrado no servidor; não use o tamanho da página atual. */
  totalItens?: number
}

export function PaginacaoDeLista({
  paginaAtual,
  temAnterior,
  temProxima,
  aoMudarPagina,
  desabilitada = false,
  rotulo,
  totalItens,
}: Props) {
  const temPaginacao = temAnterior || temProxima
  if (!temPaginacao && (totalItens === undefined || totalItens <= 0)) return null

  return (
    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
      {totalItens !== undefined && totalItens > 0 ? (
        <Text size="sm" color="secondary">
          {totalItens} {totalItens === 1 ? "item" : "itens"}
          {temPaginacao ? ` · Página ${paginaAtual}` : ""}
        </Text>
      ) : temPaginacao ? (
        <Text size="sm" color="secondary">Página {paginaAtual}</Text>
      ) : null}
      {temPaginacao ? (
        <Pagination
          page={paginaAtual}
          hasMore={temProxima}
          onChange={aoMudarPagina}
          variant="none"
          isDisabled={desabilitada}
          label={rotulo}
        />
      ) : null}
    </HStack>
  )
}
