import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { reprocessarWebhookAsaas } from "@/lib/services/plataforma/webhooks-asaas"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ params }) => {
  await exigirSuperAdminNaApi()
  const resultado = await reprocessarWebhookAsaas(params.id)
  if (!resultado) return NextResponse.json({ error: "Evento não encontrado.", code: "NAO_ENCONTRADO" }, { status: 404 })
  return NextResponse.json(resultado)
})
