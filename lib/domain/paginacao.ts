export type CursoresPorPagina = Record<number, string | null>

export function resetarConsulta(_cursores?: CursoresPorPagina): CursoresPorPagina {
  return { 1: null }
}

export function registrarCursorDaPagina(
  cursores: CursoresPorPagina,
  pagina: number,
  cursor: string | null,
): CursoresPorPagina {
  return { ...cursores, [pagina]: cursor }
}

export function obterCursorAnterior(
  cursores: CursoresPorPagina,
  paginaAtual: number,
): string | null | undefined {
  if (paginaAtual <= 1) return null
  return cursores[paginaAtual - 1]
}

export function obterCursorDaPagina(
  cursores: CursoresPorPagina,
  pagina: number,
): string | null | undefined {
  return cursores[pagina]
}
