import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryEstoque } from "@/lib/schemas/assistente"
import { consultaEstoque, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryEstoque.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await consultaEstoque(assistente, {
    busca: query.busca,
    abaixoDoMinimo: query.abaixoDoMinimo,
  })
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
