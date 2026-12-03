import { Pagination } from "@astryxdesign/core/Pagination"

type Props = {
  paginaAtual: number
  temAnterior: boolean
  temProxima: boolean
  aoMudarPagina: (pagina: number) => void
  desabilitada?: boolean
  rotulo: string
}

export function PaginacaoDeLista({
  paginaAtual,
  temAnterior,
  temProxima,
  aoMudarPagina,
  desabilitada = false,
  rotulo,
}: Props) {
  if (!temAnterior && !temProxima) return null

  return (
    <Pagination
      page={paginaAtual}
      hasMore={temProxima}
      onChange={aoMudarPagina}
      variant="none"
      isDisabled={desabilitada}
      label={rotulo}
    />
  )
}
