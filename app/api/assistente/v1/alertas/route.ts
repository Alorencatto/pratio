import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { consultaAlertas, respostaOk } from "@/lib/services/assistente/consultas"

export const GET = rotaAssistente(async ({ assistente }) => {
  const resultado = await consultaAlertas(assistente)
  return jsonAssistente(respostaOk(resultado.dados, resultado.texto))
})
