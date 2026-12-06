import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaParametroNumeroPedido } from "@/lib/schemas/assistente"
import { consultaPedidoDetalhe, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente<{ numero: string }>(async ({ params, assistente }) => {
  const { numero } = esquemaParametroNumeroPedido.parse(params)
  const resultado = await consultaPedidoDetalhe(assistente, numero)
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
