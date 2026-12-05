import Decimal from "decimal.js"
import { ErroDeNegocio } from "@/lib/http/erros"

export function conferirLinha(
  esperado: { quantidade: Decimal.Value; precoTotalCentavos: number; unidadeBase: string; nome: string },
  recebido: { quantidadeRecebida: string; precoRecebidoCentavos: number; motivoDivergencia: string },
) {
  const quantidade = new Decimal(recebido.quantidadeRecebida)
  if (esperado.unidadeBase === "UN" && !quantidade.isInteger()) {
    throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", `${esperado.nome}: informe um número inteiro de unidades.`)
  }
  if (quantidade.isZero() && recebido.precoRecebidoCentavos !== 0) {
    throw new ErroDeNegocio(422, "ITEM_NAO_RECEBIDO", `${esperado.nome}: informe valor zero para um item não recebido.`)
  }
  if (quantidade.eq(esperado.quantidade) && recebido.precoRecebidoCentavos === esperado.precoTotalCentavos) return null
  const motivo = recebido.motivoDivergencia.trim()
  if (!motivo) throw new ErroDeNegocio(422, "MOTIVO_OBRIGATORIO", `${esperado.nome}: informe o motivo da divergência.`)
  return motivo
}
