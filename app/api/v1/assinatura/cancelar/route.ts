import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { cancelarPlanoSaas } from "@/lib/services/assinatura-saas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const POST = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  return NextResponse.json({ assinatura: await cancelarPlanoSaas(contexto.tenantId) })
})
