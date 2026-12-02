import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { receberWebhookAsaas } from "@/lib/services/plataforma/webhooks-asaas"

export const POST = rota(async ({ corpo, request }) => {
  const resultado = await receberWebhookAsaas(corpo, request.headers.get("asaas-access-token"))
  if (!resultado.aceito) return NextResponse.json({ error: "Webhook não autorizado." }, { status: resultado.status })
  return NextResponse.json({ recebido: true, duplicado: resultado.duplicado ?? false })
}, { csrf: false })
