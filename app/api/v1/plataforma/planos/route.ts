import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarPlanosSaas } from "@/lib/services/plataforma/planos"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/plataforma/planos — catálogo SaaS (RF-010). */
export const GET = rota(async () => {
  await exigirSuperAdminNaApi()
  return NextResponse.json(
    { itens: await listarPlanosSaas() },
    { headers: { "Cache-Control": "no-store" } },
  )
})
