import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterAssinaturaSaas } from "@/lib/services/assinatura-saas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const { tenantId } = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  return NextResponse.json(await obterAssinaturaSaas(tenantId))
})
