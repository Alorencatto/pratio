import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaConsultaNfceSp } from "@/lib/schemas/assistente"
import { buscarNfceSpPelaUrlDoQr } from "@/lib/services/assistente/nfce-sefaz"

/**
 * POST /api/assistente/v1/compras/nfce — busca a NFC-e no portal SEFAZ-SP pela URL do QR.
 * O n8n não chama a SEFAZ direto (ECONNRESET / Imperva no host do bot); o Pratio faz o GET.
 */
export const POST = rotaAssistente(async ({ corpo }) => {
  const { url } = esquemaConsultaNfceSp.parse(corpo)
  return jsonAssistente(await buscarNfceSpPelaUrlDoQr(url))
}, { atualizarChat: false })
