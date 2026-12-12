import { after, NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { validarAssinatura } from "@/lib/integrations/ifood/assinatura"
import {
  type EventoIfoodNormalizado,
  ingerirEventoIfood,
} from "@/lib/services/integracoes/ifood/ingerir-evento"
import { processarEventoIfood } from "@/lib/services/integracoes/ifood/processar-evento"

/**
 * Webhook único do iFood (app centralizado).
 * Valida HMAC no body bruto antes do parse; responde 202 e processa em after().
 */
export async function POST(request: Request) {
  const bruto = await request.text()
  const secret = env().IFOOD_CLIENT_SECRET
  const assinatura = request.headers.get("X-IFood-Signature") ?? request.headers.get("x-ifood-signature")
  if (!secret || !validarAssinatura(bruto, assinatura, secret)) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 })
  }

  let payload: unknown
  try {
    payload = bruto ? JSON.parse(bruto) : null
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 })
  }

  const lista = Array.isArray(payload) ? payload : payload ? [payload] : []
  const pendentes: Array<{ registroId: string; normalizado: EventoIfoodNormalizado }> = []

  for (const item of lista) {
    if (!item || typeof item !== "object") continue
    const resultado = await ingerirEventoIfood(item as Record<string, unknown>)
    if (resultado.aceito && !resultado.duplicado && resultado.normalizado) {
      pendentes.push({ registroId: resultado.registroId, normalizado: resultado.normalizado })
    }
  }

  after(async () => {
    for (const item of pendentes) {
      try {
        await processarEventoIfood(item.registroId, item.normalizado)
      } catch (erro) {
        console.warn("[ifood-webhook]", item.normalizado.eventoId, erro)
      }
    }
  })

  return NextResponse.json({ recebido: true, quantidade: lista.length }, { status: 202 })
}
