import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryHoje } from "@/lib/schemas/assistente"
import { consultaHoje, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryHoje.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaHoje(assistente, query.data)
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
