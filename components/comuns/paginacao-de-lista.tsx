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
  if (!temAnterior && !temProxima) return null

  return (
    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
      {totalItens !== undefined && totalItens > 0 ? (
        <Text size="sm" color="secondary">
          {totalItens} {totalItens === 1 ? "item" : "itens"} · Página {paginaAtual}
        </Text>
      ) : (
        <Text size="sm" color="secondary">Página {paginaAtual}</Text>
      )}
      <Pagination
        page={paginaAtual}
        hasMore={temProxima}
        onChange={aoMudarPagina}
        variant="none"
        isDisabled={desabilitada}
        label={rotulo}
      />
    </HStack>
  )
}
