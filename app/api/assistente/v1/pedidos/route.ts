import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryPedidos } from "@/lib/schemas/assistente"
import { consultaPedidos, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryPedidos.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaPedidos(assistente, {
    data: query.data,
    de: query.de,
    ate: query.ate,
    status: query.status,
    cliente: query.cliente,
  })
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
