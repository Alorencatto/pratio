import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryProducao } from "@/lib/schemas/assistente"
import { consultaProducao, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryProducao.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaProducao(assistente, { inicio: query.inicio, fim: query.fim })
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
