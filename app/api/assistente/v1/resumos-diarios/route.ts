import { parseCanalQuery } from "@/lib/auth/assistente"
import { jsonAssistente, rotaAssistenteComSegredo } from "@/lib/http/rota-assistente"
import { esquemaQueryResumos } from "@/lib/schemas/assistente"
import { consultaResumosDiarios } from "@/lib/services/assistente/consultas"

/** GET /api/assistente/v1/resumos-diarios?canal=telegram — só vínculos com opt-in. */
export const GET = rotaAssistenteComSegredo(async ({ request }) => {
  const query = esquemaQueryResumos.parse(Object.fromEntries(new URL(request.url).searchParams))
  const canal = parseCanalQuery(query.canal)
  const { itens } = await consultaResumosDiarios(canal, { segredoOk: true })
  return jsonAssistente({ ok: true, dados: { itens }, itens })
})
