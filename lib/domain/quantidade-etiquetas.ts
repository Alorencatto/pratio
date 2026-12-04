export const LIMITE_ETIQUETAS_POR_PDF = 100
export const MENSAGEM_QUANTIDADE_ETIQUETAS = `Informe um número inteiro de 1 a ${LIMITE_ETIQUETAS_POR_PDF}.`

export function quantidadeDeEtiquetas(valor: string | null): number | null {
  if (valor === null) return 1
  if (!/^[0-9]+$/.test(valor)) return null
  const quantidade = Number(valor)
  return quantidade >= 1 && quantidade <= LIMITE_ETIQUETAS_POR_PDF ? quantidade : null
}
