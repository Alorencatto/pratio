import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaCotaAssistente } from "@/lib/schemas/assistente"
import { consumirCotaDoAssistente } from "@/lib/services/assistente/cota"

/**
 * POST /api/assistente/v1/cota — n8n consulta/consome créditos antes do modelo (#180).
 * Confirmar/cancelar/desfazer não devem chamar este endpoint.
 */
export const POST = rotaAssistente(async ({ corpo, assistente }) => {
  const entrada = esquemaCotaAssistente.parse(corpo)
  return jsonAssistente(await consumirCotaDoAssistente(assistente, entrada))
}, { atualizarChat: false })
