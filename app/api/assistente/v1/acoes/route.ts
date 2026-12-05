import { ErroDeNegocio } from "@/lib/http/erros"
import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaPrepararAcao } from "@/lib/schemas/assistente"
import { prepararAcao } from "@/lib/services/assistente/acoes"

export const POST = rotaAssistente(async ({ corpo, request, assistente }) => {
  const chave = request.headers.get("Idempotency-Key")?.trim()
  if (!chave || chave.length > 150) throw new ErroDeNegocio(422, "CHAVE_INVALIDA", "Informe uma chave de idempotência válida.")
  return jsonAssistente(await prepararAcao(assistente, esquemaPrepararAcao.parse(corpo), chave))
}, { atualizarChat: false })
