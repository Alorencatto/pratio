import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarEventosWebhook } from "@/lib/services/plataforma/assinaturas"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  await exigirSuperAdminNaApi()
  return NextResponse.json({ eventos: await listarEventosWebhook() })
})
