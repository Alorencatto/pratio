import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryMargens } from "@/lib/schemas/assistente"
import { consultaMargens, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryMargens.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaMargens(assistente, {
    inicio: query.inicio,
    fim: query.fim,
    produto: query.produto,
  })
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
