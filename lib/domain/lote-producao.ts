import { somarDias, type ISODateString } from "./datas"

/** Código legível sugerido para o lote da ordem: OP-AAAAMMDD-N (N = sequência do item no dia). */
export function sugerirCodigoDoLote(data: ISODateString, sequencia: number): string {
  return `OP-${data.replaceAll("-", "")}-${sequencia}`
}

/** Validade sugerida a partir dos dias de validade do produto; sem dias, o lote fica sem validade. */
export function validadeSugeridaDaProducao(
  data: ISODateString,
  validadeDias: number | null | undefined,
): ISODateString | undefined {
  if (validadeDias === null || validadeDias === undefined) return undefined
  return somarDias(data, validadeDias)
}

export interface ItemParaLoteSugerido {
  produtoId: string
  estocavel?: boolean
  validadeDias?: number | null
  quantidadeProduzida: number
}

export type LoteSugerido = { validade?: ISODateString; codigoLote: string }

/**
 * #195: um lote por produto estocável produzido no dia, com validade do cadastro e código legível.
 * A sequência segue a ordem dos itens do dia (o primeiro lote produzido é 1).
 */
export function sugerirLotesDosItens(
  data: ISODateString,
  itens: readonly ItemParaLoteSugerido[],
): Record<string, LoteSugerido> {
  const lotes: Record<string, LoteSugerido> = {}
  let sequencia = 0
  for (const item of itens) {
    if (!item.estocavel || item.quantidadeProduzida <= 0) continue
    sequencia += 1
    const validade = validadeSugeridaDaProducao(data, item.validadeDias)
    lotes[item.produtoId] = {
      codigoLote: sugerirCodigoDoLote(data, sequencia),
      ...(validade ? { validade } : {}),
    }
  }
  return lotes
}
