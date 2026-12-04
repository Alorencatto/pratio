import { lerIdentidadeDoCanal } from "@/lib/auth/assistente"
import { jsonAssistente, rotaAssistenteComSegredo } from "@/lib/http/rota-assistente"
import { esquemaConsumirCodigo } from "@/lib/schemas/assistente"
import { consumirCodigoDeVinculo } from "@/lib/services/plataforma/assistente-vinculos"

/** POST /api/assistente/v1/vinculos — consome código de vínculo (n8n → Pratio). Sem CSRF. */
export const POST = rotaAssistenteComSegredo(async ({ request, corpo }) => {
  const identidade = lerIdentidadeDoCanal(request)
  const { codigo } = esquemaConsumirCodigo.parse(corpo)
  const resultado = await consumirCodigoDeVinculo({
    codigo,
    canal: identidade.canal,
    usuarioCanal: identidade.usuarioCanal,
    chatId: identidade.chatId,
  })
  return jsonAssistente({
    ok: true,
    texto: resultado.texto,
    dados: {
      vinculoId: resultado.vinculoId,
      tenantId: resultado.tenantId,
      papel: resultado.papel,
      nomeUsuario: resultado.nomeUsuario,
      nomeNegocio: resultado.nomeNegocio,
    },
  })
})
