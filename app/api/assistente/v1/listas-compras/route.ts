import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaQueryListaCompras } from "@/lib/schemas/assistente"
import { consultarLista } from "@/lib/services/assistente/listas-compras"

export const GET = rotaAssistente(async ({ request, assistente }) => {
  const query = esquemaQueryListaCompras.parse(Object.fromEntries(new URL(request.url).searchParams))
  return jsonAssistente(await consultarLista(assistente, query))
})
