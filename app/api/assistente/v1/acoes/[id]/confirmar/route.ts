import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { resolverAcao } from "@/lib/services/assistente/acoes"

export const POST = rotaAssistente<{ id: string }>(async ({ assistente, params }) => {
  return jsonAssistente(await resolverAcao(assistente, params.id, "confirmar"))
}, { atualizarChat: false })
