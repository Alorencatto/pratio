import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaEventoAuditoriaAssistente } from "@/lib/schemas/assistente"
import { registrarEventoDoAssistente } from "@/lib/services/assistente/auditoria"

export const POST = rotaAssistente(async ({ corpo, assistente }) => {
  const evento = esquemaEventoAuditoriaAssistente.parse(corpo)
  return jsonAssistente(await registrarEventoDoAssistente(assistente, evento))
}, { atualizarChat: false })
