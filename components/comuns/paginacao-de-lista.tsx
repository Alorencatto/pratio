import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"

import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

type Props = {
  paginaAtual: number
  temAnterior: boolean
  temProxima: boolean
  aoMudarPagina: (pagina: number) => void
  desabilitada?: boolean
  rotulo: string
  /** Total filtrado no servidor; não use o tamanho da página atual. */
  totalItens?: number
  /** Quantidade de itens renderizados na página atual. */
  itensNaPagina?: number
  /** Tamanho da página configurado na listagem (padrão 15). */
  tamanhoPagina?: number
}

export function PaginacaoDeLista({
  paginaAtual,
  temAnterior,
  temProxima,
  aoMudarPagina,
  desabilitada = false,
  rotulo,
  totalItens,
  itensNaPagina,
  tamanhoPagina = LIMITE_PADRAO_LISTA,
}: Props) {
  const temPaginacao = temAnterior || temProxima
  if (!temPaginacao && (totalItens === undefined || totalItens <= 0)) return null

  const inicio = (paginaAtual - 1) * tamanhoPagina + 1
  const fimCalculado =
    itensNaPagina !== undefined
      ? inicio + Math.max(itensNaPagina, 1) - 1
      : totalItens !== undefined
        ? Math.min(paginaAtual * tamanhoPagina, totalItens)
        : paginaAtual * tamanhoPagina
  const fim = totalItens !== undefined ? Math.min(fimCalculado, totalItens) : fimCalculado

  const resumo =
    totalItens !== undefined && totalItens > 0
      ? `${inicio}–${fim} de ${totalItens}`
      : `Página ${paginaAtual}`

  return (
    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap" aria-label={rotulo}>
      <Text size="sm" color="secondary">
        {resumo}
      </Text>
      {temPaginacao ? (
        <HStack gap={2} vAlign="center">
          <Button
            label="Anterior"
            variant="secondary"
            size="sm"
            isDisabled={desabilitada || !temAnterior}
            onClick={() => aoMudarPagina(paginaAtual - 1)}
          />
          <Text size="sm" color="secondary">
            Página {paginaAtual}
          </Text>
          <Button
            label="Próxima"
            variant="secondary"
            size="sm"
            isDisabled={desabilitada || !temProxima}
            onClick={() => aoMudarPagina(paginaAtual + 1)}
          />
        </HStack>
      ) : null}
    </HStack>
  )
}
