import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { apresentarLista } from "@/lib/services/assistente/listas-compras"
import { obterLista } from "@/lib/services/listas-compras"

export const GET = rotaAssistente<{ id: string }>(async ({ params, assistente }) => {
  const lista = await obterLista(assistente.tenantId, assistente.papel, params.id)
  return jsonAssistente(apresentarLista(lista, false))
})
