import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryEntregas } from "@/lib/schemas/assistente"
import { consultaEntregas, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryEntregas.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaEntregas(assistente, query.data)
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
